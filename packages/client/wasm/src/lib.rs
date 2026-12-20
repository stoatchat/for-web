use std::sync::Arc;

use js_sys::Uint8Array;
use openmls::{
  credentials::{BasicCredential, CredentialWithKey},
  framing::{MlsMessageBodyIn, MlsMessageIn, MlsMessageOut},
  group::{GroupId, MlsGroup, MlsGroupJoinConfig, StagedWelcome},
  key_packages::KeyPackage as OpenMlsKeyPackage,
  prelude::SignatureScheme,
  treesync::RatchetTreeIn,
};
use openmls_basic_credential::SignatureKeyPair;
use openmls_rust_crypto::RustCrypto;
use openmls_traits::{OpenMlsProvider, types::Ciphersuite};
use store::DbStorage;
use tls_codec::{Deserialize, Serialize};
use wasm_bindgen::prelude::*;

mod store;

// #[wasm_bindgen]
// extern "C" {
//   fn alert(s: &str);

//   #[wasm_bindgen(js_namespace = console)]
//   fn log(s: &str);
// }

#[wasm_bindgen(start)]
pub fn init() -> Result<(), JsValue> {
  #[cfg(feature = "console_error_panic_hook")]
  console_error_panic_hook::set_once();
  Ok(())
}

/// The ciphersuite used here. Fixed in order to reduce the binary size.
static CIPHERSUITE: Ciphersuite = Ciphersuite::MLS_128_DHKEMX25519_CHACHA20POLY1305_SHA256_Ed25519;
static SIG_SCHEME: SignatureScheme = SignatureScheme::ED25519;

pub struct MlsProvider {
  crypto: RustCrypto,
  key_store: DbStorage,
}

impl OpenMlsProvider for MlsProvider {
  type CryptoProvider = RustCrypto;
  type RandProvider = RustCrypto;
  type StorageProvider = DbStorage;

  fn storage(&self) -> &Self::StorageProvider {
    &self.key_store
  }

  fn crypto(&self) -> &Self::CryptoProvider {
    &self.crypto
  }

  fn rand(&self) -> &Self::RandProvider {
    &self.crypto
  }
}

#[wasm_bindgen]
pub struct Provider(Arc<MlsProvider>);

impl AsRef<MlsProvider> for Provider {
  fn as_ref(&self) -> &MlsProvider {
    &self.0
  }
}

// impl AsMut<MlsProvider> for Provider {
//   fn as_mut(&mut self) -> &mut MlsProvider {
//     self.0.as_mut()
//   }
// }

#[wasm_bindgen]
impl Provider {
  /// Get or create a Provider with the given IndexedDB name
  pub async fn get(name: &str) -> Result<Self, JsError> {
    let key_store = DbStorage::new(name).await?;

    Ok(Self(Arc::new(MlsProvider {
      crypto: RustCrypto::default(),
      key_store,
    })))
  }

  pub fn clone(&self) -> Self {
    Self(self.0.clone())
  }
}

fn cred_from_key(name: &str, keypair: &SignatureKeyPair) -> CredentialWithKey {
  CredentialWithKey {
    credential: BasicCredential::new(name.as_bytes().to_vec()).into(),
    signature_key: keypair.public().into(),
  }
}

#[wasm_bindgen]
pub struct Identity {
  provider: Provider,
  credential_with_key: CredentialWithKey,
  keypair: SignatureKeyPair,
}

#[wasm_bindgen]
impl Identity {
  #[wasm_bindgen(constructor)]
  pub fn new(provider: &Provider, name: &str) -> Result<Identity, JsError> {
    let keypair = SignatureKeyPair::new(SIG_SCHEME)?;
    provider.0.storage().write_ident(name, &keypair)?;

    Ok(Identity {
      provider: provider.clone(),
      credential_with_key: cred_from_key(name, &keypair),
      keypair,
    })
  }

  /// Load Identity from provider store
  pub fn load(provider: &Provider, name: &str) -> Result<Identity, JsError> {
    provider.0.storage().read_ident(name)?.map_or_else(
      || Err(JsError::new(&"Identity key not found")),
      |keypair| {
        Ok(Identity {
          provider: provider.clone(),
          credential_with_key: cred_from_key(name, &keypair),
          keypair,
        })
      },
    )
  }

  #[wasm_bindgen(getter)]
  pub fn provider(&self) -> Provider {
    self.provider.clone()
  }

  /// Public key
  #[wasm_bindgen(getter)]
  pub fn pubkey(&self) -> Vec<u8> {
    self.keypair.public().into()
  }

  /// Public session identity (send to server)
  pub fn key_package(&self) -> Result<KeyPackage, JsError> {
    Ok(KeyPackage(
      OpenMlsKeyPackage::builder()
        .build(
          CIPHERSUITE,
          self.provider.0.as_ref(),
          &self.keypair,
          self.credential_with_key.clone(),
        )?
        .key_package()
        .clone(),
    ))
  }
}

#[wasm_bindgen]
pub struct Group {
  provider: Provider,
  mls_group: MlsGroup,
}

#[wasm_bindgen]
pub struct AddMessages {
  proposal: Uint8Array,
  commit: Uint8Array,
  welcome: Uint8Array,
}

#[wasm_bindgen]
impl AddMessages {
  #[wasm_bindgen(getter)]
  pub fn proposal(&self) -> Uint8Array {
    self.proposal.clone()
  }
  #[wasm_bindgen(getter)]
  pub fn commit(&self) -> Uint8Array {
    self.commit.clone()
  }
  #[wasm_bindgen(getter)]
  pub fn welcome(&self) -> Uint8Array {
    self.welcome.clone()
  }
}

#[wasm_bindgen]
impl Group {
  /// Create a new group
  pub fn create_new(
    provider: &Provider,
    founder: &Identity,
    group_id: &str,
  ) -> Result<Group, JsError> {
    let group_id = group_id.as_bytes().to_vec();

    let mls_group = MlsGroup::builder()
      .ciphersuite(CIPHERSUITE)
      .with_group_id(GroupId::from_slice(&group_id))
      .build(
        provider.as_ref(),
        &founder.keypair,
        founder.credential_with_key.clone(),
      )?;

    Ok(Group {
      provider: provider.clone(),
      mls_group,
    })
  }

  /// Join group using a Welcome message
  pub fn join(
    provider: &Provider,
    mut welcome: &[u8],
    ratchet_tree: RatchetTree,
  ) -> Result<Group, JsError> {
    let welcome = match MlsMessageIn::tls_deserialize(&mut welcome)?.extract() {
      MlsMessageBodyIn::Welcome(welcome) => Ok(welcome),
      other => Err(openmls::error::ErrorString::from(format!(
        "expected a message of type welcome, got {other:?}",
      ))),
    }?;
    let config = MlsGroupJoinConfig::builder().build();
    let mls_group =
      StagedWelcome::new_from_welcome(provider.as_ref(), &config, welcome, Some(ratchet_tree.0))?
        .into_group(provider.as_ref())?;

    Ok(Group {
      provider: provider.clone(),
      mls_group,
    })
  }

  /// Load known group from store
  pub fn load(provider: &Provider, group_id: &str) -> Result<Group, JsError> {
    let group_id = group_id.as_bytes().to_vec();
    let mls_group = MlsGroup::load(provider.0.storage(), &GroupId::from_slice(&group_id))?
      .ok_or_else(|| JsError::new(&"Group not found"))?;

    Ok(Group {
      provider: provider.clone(),
      mls_group,
    })
  }

  #[wasm_bindgen(getter)]
  pub fn provider(&self) -> Provider {
    self.provider.clone()
  }

  pub fn export_ratchet_tree(&self) -> RatchetTree {
    RatchetTree(self.mls_group.export_ratchet_tree().into())
  }

  pub fn propose_and_commit_add(
    &mut self,
    sender: &Identity,
    new_member: &KeyPackage,
  ) -> Result<AddMessages, JsError> {
    let (proposal_msg, _proposal_ref) =
      self
        .mls_group
        .propose_add_member(self.provider.as_ref(), &sender.keypair, &new_member.0)?;

    let (commit_msg, welcome_msg, _group_info) = self
      .mls_group
      .commit_to_pending_proposals(self.provider.as_ref(), &sender.keypair)?;

    let welcome_msg = welcome_msg.ok_or(NoWelcomeError)?;

    let proposal = mls_message_to_uint8array(&proposal_msg);
    let commit = mls_message_to_uint8array(&commit_msg);
    let welcome = mls_message_to_uint8array(&welcome_msg);

    Ok(AddMessages {
      proposal,
      commit,
      welcome,
    })
  }

  pub fn merge_pending_commit(&mut self) -> Result<(), JsError> {
    self
      .mls_group
      .merge_pending_commit(self.provider.as_ref())
      .map_err(|e| e.into())
  }

  pub fn create_message(&mut self, sender: &Identity, msg: &[u8]) -> Result<Vec<u8>, JsError> {
    let msg_out = &self
      .mls_group
      .create_message(self.provider.as_ref(), &sender.keypair, msg)?;
    let mut serialized = vec![];
    msg_out.tls_serialize(&mut serialized)?;
    Ok(serialized)
  }

  pub fn process_message(&mut self, mut msg: &[u8]) -> Result<Vec<u8>, JsError> {
    let msg = MlsMessageIn::tls_deserialize(&mut msg)?;

    let msg = match msg.extract() {
      openmls::framing::MlsMessageBodyIn::PublicMessage(msg) => self
        .mls_group
        .process_message(self.provider.as_ref(), msg)?,

      openmls::framing::MlsMessageBodyIn::PrivateMessage(msg) => self
        .mls_group
        .process_message(self.provider.as_ref(), msg)?,
      openmls::framing::MlsMessageBodyIn::Welcome(_) => todo!(),
      openmls::framing::MlsMessageBodyIn::GroupInfo(_) => todo!(),
      openmls::framing::MlsMessageBodyIn::KeyPackage(_) => todo!(),
      #[cfg(feature = "targeted-messages-draft")]
      openmls::framing::MlsMessageBodyIn::TargetedMessage(_) => todo!(),
    };

    match msg.into_content() {
      openmls::framing::ProcessedMessageContent::ApplicationMessage(app_msg) => {
        Ok(app_msg.into_bytes())
      }
      openmls::framing::ProcessedMessageContent::ProposalMessage(proposal)
      | openmls::framing::ProcessedMessageContent::ExternalJoinProposalMessage(proposal) => {
        self
          .mls_group
          .store_pending_proposal(self.provider.0.storage(), *proposal)?;
        Ok(vec![])
      }
      openmls::framing::ProcessedMessageContent::StagedCommitMessage(staged_commit) => {
        self
          .mls_group
          .merge_staged_commit(self.provider.as_ref(), *staged_commit)?;
        Ok(vec![])
      }
      openmls::framing::ProcessedMessageContent::OwnPendingCommit => {
        self
          .mls_group
          .merge_pending_commit(self.provider.as_ref())?;
        Ok(vec![])
      }
      // Own PrivateMessages echoed by the DS cannot be decrypted, so skip
      // them.
      openmls::framing::ProcessedMessageContent::OwnPrivateMessage => Ok(vec![]),
      #[cfg(feature = "extensions-draft")]
      openmls::framing::ProcessedMessageContent::UnresolvedAppDataCommit(_) => {
        unimplemented!("openmls-wasm does not support AppDataUpdate proposals")
      }
    }
  }

  pub fn export_key(
    &self,
    label: &str,
    context: &[u8],
    key_length: usize,
  ) -> Result<Vec<u8>, JsError> {
    self
      .mls_group
      .export_secret(self.provider.0.crypto(), label, context, key_length)
      .map_err(|e| e.into())
  }
}

#[wasm_bindgen]
#[derive(Debug)]
pub struct NoWelcomeError;

impl std::fmt::Display for NoWelcomeError {
  fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
    write!(f, "no welcome")
  }
}

impl std::error::Error for NoWelcomeError {}

#[wasm_bindgen]
pub struct KeyPackage(OpenMlsKeyPackage);

#[wasm_bindgen]
impl KeyPackage {
  /// Serialize this KeyPackage to bytes
  #[wasm_bindgen]
  pub fn to_bytes(&self) -> Vec<u8> {
    self.0.tls_serialize_detached().unwrap()
  }

  /// Deserialize a KeyPackage from bytes
  #[wasm_bindgen]
  pub fn from_bytes(bytes: &[u8]) -> Result<KeyPackage, JsError> {
    let mut s = bytes;
    let kp_in = openmls::key_packages::KeyPackageIn::tls_deserialize(&mut s)
      .map_err(|e| JsError::new(&format!("KeyPackage deserialization error: {e}")))?;
    let kp = kp_in
      .validate(
        &openmls_rust_crypto::RustCrypto::default(),
        openmls::prelude::ProtocolVersion::Mls10,
      )
      .map_err(|e| JsError::new(&format!("KeyPackage validation error: {e}")))?;
    Ok(KeyPackage(kp))
  }
}

#[wasm_bindgen]
pub struct RatchetTree(RatchetTreeIn);

#[wasm_bindgen]
impl RatchetTree {
  /// Serialize this RatchetTree to bytes
  #[wasm_bindgen]
  pub fn to_bytes(&self) -> Vec<u8> {
    self.0.tls_serialize_detached().unwrap()
  }

  /// Deserialize a RatchetTree from bytes
  #[wasm_bindgen]
  pub fn from_bytes(bytes: &[u8]) -> Result<RatchetTree, JsError> {
    let mut s = bytes;
    let tree = RatchetTreeIn::tls_deserialize(&mut s)
      .map_err(|e| JsError::new(&format!("RatchetTree deserialization error: {e}")))?;
    Ok(RatchetTree(tree))
  }
}

fn mls_message_to_uint8array(msg: &MlsMessageOut) -> Uint8Array {
  // see https://github.com/rustwasm/wasm-bindgen/issues/1619#issuecomment-505065294

  let mut serialized = vec![];
  msg.tls_serialize(&mut serialized).unwrap();

  unsafe { Uint8Array::new(&Uint8Array::view(&serialized)) }
}
