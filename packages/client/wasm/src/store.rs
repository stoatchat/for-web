use core::fmt;
use indexed_db::Database;
use js_sys::{ArrayBuffer, Uint8Array};
use openmls_traits::storage::{CURRENT_VERSION, Entity, StorageProvider, traits};
use std::collections::{HashMap, hash_map};
use std::sync::{Arc, PoisonError, RwLock, RwLockReadGuard, RwLockWriteGuard};
use wasm_bindgen::JsError;
use wasm_bindgen::prelude::*;

#[wasm_bindgen]
extern "C" {
  #[wasm_bindgen(js_namespace = console)]
  fn log(s: &str);

  #[wasm_bindgen(js_namespace = console)]
  fn error(s: JsError);
}

//======================== Error Conversion ========================

#[derive(Debug)]
pub struct StoreErr(String);

impl std::error::Error for StoreErr {}

type ReadErr<'a> = PoisonError<RwLockReadGuard<'a, HashMap<Vec<u8>, Vec<u8>>>>;
type WriteErr<'a> = PoisonError<RwLockWriteGuard<'a, HashMap<Vec<u8>, Vec<u8>>>>;

impl From<ReadErr<'_>> for StoreErr {
  fn from(e: ReadErr<'_>) -> Self {
    Self(e.to_string())
  }
}

impl From<WriteErr<'_>> for StoreErr {
  fn from(e: WriteErr<'_>) -> Self {
    Self(e.to_string())
  }
}

impl From<serde_json::Error> for StoreErr {
  fn from(e: serde_json::Error) -> Self {
    Self(e.to_string())
  }
}

impl fmt::Display for StoreErr {
  fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
    write!(f, "{}", self.0)
  }
}

//======================== Base Read/Write ========================

#[derive(Clone)]
pub struct DbStorage {
  cache: Arc<RwLock<HashMap<Vec<u8>, Vec<u8>>>>,
  db: Arc<Database<StoreErr>>,
}

const STORE_NAME: &str = "data";

fn db_err(e: indexed_db::Error<StoreErr>) -> JsError {
  JsError::new(&format!("OpenMLS I/O Error: {e}"))
}
fn rw_err(e: indexed_db::Error<StoreErr>) {
  error(db_err(e));
}
fn cl_err(_: WriteErr<'_>) -> StoreErr {
  StoreErr("Cache open failed".into())
}
fn dl_err(_: JsValue) -> StoreErr {
  StoreErr("Data load failed".into())
}

fn build_key_from_vec(label: &[u8], key: &[u8]) -> Vec<u8> {
  let mut rkey = Vec::with_capacity(label.len() + key.len());
  rkey.extend_from_slice(&label);
  rkey.extend_from_slice(&key);
  rkey
}
// fn build_key<K: Serialize>(label: &[u8], key: K) -> Result<Vec<u8>, StoreErr> {
//   serde_json::to_vec(&key)
//     .map(|key| build_key_from_vec(label, key.as_ref()))
//     .map_err(|e| e.into())
// }
fn epoch_key_pairs_id(
  group_id: &impl traits::GroupId<CURRENT_VERSION>,
  epoch: &impl traits::EpochKey<CURRENT_VERSION>,
  leaf_index: u32,
) -> Result<Vec<u8>, StoreErr> {
  let id = serde_json::to_vec(group_id)?;
  let ep = serde_json::to_vec(epoch)?;
  let li = serde_json::to_vec(&leaf_index)?;

  let mut key = Vec::with_capacity(id.len() + ep.len() + li.len());
  key.extend_from_slice(&id);
  key.extend_from_slice(&ep);
  key.extend_from_slice(&li);
  Ok(key)
}

/// Convert JsValue to Vec<u8> or throw
fn js_to_vec(val: JsValue) -> Result<Vec<u8>, JsValue> {
  if val.has_type::<ArrayBuffer>() {
    return Ok(Uint8Array::new(&val).to_vec());
  }
  Ok(val.dyn_into::<Uint8Array>()?.to_vec())
}

impl DbStorage {
  pub async fn new(db_name: &str) -> Result<Self, JsError> {
    let cache = Arc::new(RwLock::new(HashMap::new()));
    let db = Arc::new(
      indexed_db::Factory::<StoreErr>::get()
        .map_err(db_err)?
        .open(db_name, CURRENT_VERSION.into(), async |e| {
          if e.old_version() != 0 {
            return Err(indexed_db::Error::VersionTooOld);
          }

          //Create store if it doesn't exist
          let db = e.database();
          if !db.object_store_names().contains(&STORE_NAME.into()) {
            db.build_object_store(STORE_NAME).create()?;
          }

          Ok(())
        })
        .await
        .map_err(db_err)?,
    );

    //Populate cache from disk
    let cc = cache.clone();
    db.transaction(&[STORE_NAME])
      .run(|tx| async move {
        let store = tx.object_store(STORE_NAME)?;
        let mut cursor = store.cursor().open().await?;
        let mut crw = cc.write().map_err(cl_err)?;
        while let Some(value) = cursor.value() {
          crw.insert(
            js_to_vec(cursor.key().unwrap()).map_err(dl_err)?,
            js_to_vec(value).map_err(dl_err)?,
          );
          cursor.advance(1).await?;
        }
        Ok(())
      })
      .await
      .map_err(db_err)?;

    Ok(Self { cache, db })
  }

  fn read<V: Entity<CURRENT_VERSION>>(
    &self,
    label: &[u8],
    key: &[u8],
  ) -> Result<Option<V>, StoreErr> {
    let cache = self.cache.read()?;

    //TODO Debug
    log(&format!(
      "READ KEY {}:{}",
      str::from_utf8(label).unwrap(),
      str::from_utf8(key).unwrap()
    ));

    //Read from cache
    let rkey = build_key_from_vec(label, key);
    Ok(if let Some(value) = cache.get(&rkey) {
      Some(serde_json::from_slice::<'_, V>(value)?)
    } else {
      None
    })
  }

  fn read_list<V: Entity<CURRENT_VERSION>>(
    &self,
    label: &[u8],
    key: &[u8],
  ) -> Result<Vec<V>, StoreErr> {
    let cache = self.cache.read()?;

    //TODO Debug
    log(&format!(
      "READ LIST KEY {}:{}",
      str::from_utf8(label).unwrap(),
      str::from_utf8(key).unwrap()
    ));

    //Read from cache
    let rkey = build_key_from_vec(label, key);
    let value: Vec<Vec<u8>> = match cache.get(&rkey) {
      Some(bytes) => serde_json::from_slice(bytes).unwrap(),
      None => vec![],
    };

    value
      .iter()
      .map(|bytes| serde_json::from_slice(bytes))
      .collect::<Result<Vec<V>, _>>()
      .map_err(|e| e.into())
  }

  fn read_dict<V: Entity<CURRENT_VERSION>>(
    &self,
    label: &[u8],
    key: &[u8],
  ) -> Result<HashMap<String, Vec<V>>, StoreErr> {
    let cache = self.cache.read()?;

    //TODO Debug
    log(&format!(
      "READ DICT KEY {}:{}",
      str::from_utf8(label).unwrap(),
      str::from_utf8(key).unwrap()
    ));

    //Read from cache
    let rkey = build_key_from_vec(label, key);
    let value: Vec<Vec<u8>> = match cache.get(&rkey) {
      Some(bytes) => serde_json::from_slice(bytes).unwrap(),
      None => vec![],
    };

    value
      .iter()
      .map(|bytes| serde_json::from_slice(bytes))
      .collect::<Result<HashMap<String, Vec<V>>, _>>()
      .map_err(|e| e.into())
  }

  fn write(&self, label: &[u8], key: &[u8], value: Vec<u8>) -> Result<(), StoreErr> {
    let mut cache = self.cache.write()?;

    //TODO Debug
    log(&format!(
      "WRITE KEY {}:{}",
      str::from_utf8(label).unwrap(),
      str::from_utf8(key).unwrap()
    ));

    //Write to cache
    let rkey = build_key_from_vec(label, key);
    cache.insert(rkey.clone(), value.clone());

    //Async write to disk
    self.write_db(rkey, value);

    Ok(())
  }

  fn append(&self, label: &[u8], key: &[u8], value: Vec<u8>) -> Result<(), StoreErr> {
    let mut cache = self.cache.write()?;

    //TODO Debug
    log(&format!(
      "APPEND KEY {}:{} [{}]",
      str::from_utf8(label).unwrap(),
      str::from_utf8(key).unwrap(),
      str::from_utf8(&value).unwrap(),
    ));

    //Write to cache
    let rkey = build_key_from_vec(label, key);
    let mut bytes = cache.entry(rkey.clone()).or_insert_with(|| b"[]".to_vec());
    let mut list: Vec<Vec<u8>> = serde_json::from_slice(&bytes)?;
    list.push(value);
    bytes.clear();
    serde_json::to_writer(&mut bytes, &list)?;

    //Async write to disk
    self.write_db(rkey, bytes.clone());

    Ok(())
  }

  fn put_dict(
    &self,
    label: &[u8],
    key: &[u8],
    dict_key: String,
    value: Vec<u8>,
  ) -> Result<(), StoreErr> {
    let mut cache = self.cache.write()?;

    //TODO Debug
    log(&format!(
      "PUT DICT KEY {}:{} [{}]",
      str::from_utf8(label).unwrap(),
      str::from_utf8(key).unwrap(),
      dict_key,
    ));

    //Write to cache
    let rkey = build_key_from_vec(label, key);
    let mut bytes = cache.entry(rkey.clone()).or_insert_with(|| b"{}".to_vec());
    let mut dict: HashMap<String, Vec<u8>> = serde_json::from_slice(&bytes)?;
    dict.insert(dict_key, value);
    bytes.clear();
    serde_json::to_writer(&mut bytes, &dict)?;

    //Async write to disk
    self.write_db(rkey, bytes.clone());

    Ok(())
  }

  /// Async write to disk
  fn write_db(&self, key: Vec<u8>, value: Vec<u8>) {
    let db = self.db.clone();
    js_sys::futures::spawn_local(async move {
      let _ = db
        .transaction(&[STORE_NAME])
        .rw()
        .run(|tx| async move {
          let store = tx.object_store(STORE_NAME)?;
          store
            .put_kv(
              &Uint8Array::new_from_slice(&key),
              &Uint8Array::new_from_slice(&value),
            )
            .await?;
          Ok(())
        })
        .await
        .map_err(rw_err);
    });
  }

  fn delete(&self, label: &[u8], key: &[u8]) -> Result<(), StoreErr> {
    let mut cache = self.cache.write()?;

    //TODO Debug
    log(&format!(
      "DELETE KEY {}:{}",
      str::from_utf8(label).unwrap(),
      str::from_utf8(key).unwrap()
    ));

    //Write to cache
    let rkey = build_key_from_vec(label, key);
    cache.remove(&rkey);

    //Async write to disk
    let db = self.db.clone();
    js_sys::futures::spawn_local(async move {
      let _ = db
        .transaction(&[STORE_NAME])
        .rw()
        .run(|tx| async move {
          let store = tx.object_store(STORE_NAME)?;
          store.delete(&Uint8Array::new_from_slice(&rkey)).await?;
          Ok(())
        })
        .await
        .map_err(rw_err);
    });

    Ok(())
  }

  fn remove_item(&self, label: &[u8], key: &[u8], value: &Vec<u8>) -> Result<(), StoreErr> {
    let mut cache = self.cache.write()?;

    //TODO Debug
    log(&format!(
      "REM LIST KEY {}:{} [{}]",
      str::from_utf8(label).unwrap(),
      str::from_utf8(key).unwrap(),
      str::from_utf8(value).unwrap()
    ));

    //Write to cache if changed
    let rkey = build_key_from_vec(label, key);
    if let hash_map::Entry::Occupied(mut entry) = cache.entry(rkey.clone()) {
      let mut bytes = entry.get_mut();
      let mut list: Vec<Vec<u8>> = serde_json::from_slice(&bytes)?;
      if let Some(pos) = list.iter().position(|v| v == value) {
        list.remove(pos);
        if list.is_empty() {
          self.delete(label, key)?;
        } else {
          bytes.clear();
          serde_json::to_writer(&mut bytes, &list)?;
          self.write_db(rkey, bytes.clone());
        }
      }
    }

    Ok(())
  }

  fn delete_dict(&self, label: &[u8], key: &[u8], dict_key: &String) -> Result<(), StoreErr> {
    let mut cache = self.cache.write()?;

    //TODO Debug
    log(&format!(
      "REM DICT KEY {}:{} [{}]",
      str::from_utf8(label).unwrap(),
      str::from_utf8(key).unwrap(),
      dict_key
    ));

    //Write to cache if changed
    let rkey = build_key_from_vec(label, key);
    if let hash_map::Entry::Occupied(mut entry) = cache.entry(rkey.clone()) {
      let mut bytes = entry.get_mut();
      let mut dict: HashMap<String, Vec<u8>> = serde_json::from_slice(&bytes)?;
      if dict.remove(dict_key).is_some() {
        if dict.is_empty() {
          self.delete(label, key)?;
        } else {
          bytes.clear();
          serde_json::to_writer(&mut bytes, &dict)?;
          self.write_db(rkey, bytes.clone());
        }
      }
    }

    Ok(())
  }

  /// Write Identity key name
  pub fn write_ident<SignatureKeyPair: traits::SignatureKeyPair<CURRENT_VERSION>>(
    &self,
    name: &str,
    kp: &SignatureKeyPair,
  ) -> Result<(), StoreErr> {
    self.write(IDENT_LABEL, name.as_bytes(), serde_json::to_vec(&kp)?)
  }

  /// Retrieve Identity key by name
  pub fn read_ident<SignatureKeyPair: traits::SignatureKeyPair<CURRENT_VERSION>>(
    &self,
    name: &str,
  ) -> Result<Option<SignatureKeyPair>, StoreErr> {
    self.read(IDENT_LABEL, name.as_bytes())
  }
}

//======================== StorageProvider Implementation ========================

const IDENT_LABEL: &[u8] = b"IdentName";

const KEY_PACKAGE_LABEL: &[u8] = b"KeyPackage";
const PSK_LABEL: &[u8] = b"Psk";
const ENCRYPTION_KEY_PAIR_LABEL: &[u8] = b"EncryptionKeyPair";
const SIGNATURE_KEY_PAIR_LABEL: &[u8] = b"SignatureKeyPair";
const EPOCH_KEY_PAIRS_LABEL: &[u8] = b"EpochKeyPairs";

// related to PublicGroup
const TREE_LABEL: &[u8] = b"Tree";
const GROUP_CONTEXT_LABEL: &[u8] = b"GroupContext";
const INTERIM_TRANSCRIPT_HASH_LABEL: &[u8] = b"InterimTranscriptHash";
const CONFIRMATION_TAG_LABEL: &[u8] = b"ConfirmationTag";

// related to MlsGroup
const JOIN_CONFIG_LABEL: &[u8] = b"MlsGroupJoinConfig";
const OWN_LEAF_NODES_LABEL: &[u8] = b"OwnLeafNodes";
const GROUP_STATE_LABEL: &[u8] = b"GroupState";
const QUEUED_PROPOSAL_LABEL: &[u8] = b"QueuedProposal";
const PROPOSAL_QUEUE_REFS_LABEL: &[u8] = b"ProposalQueueRefs";
const OWN_LEAF_NODE_INDEX_LABEL: &[u8] = b"OwnLeafNodeIndex";
const EPOCH_SECRETS_LABEL: &[u8] = b"EpochSecrets";
const RESUMPTION_PSK_STORE_LABEL: &[u8] = b"ResumptionPsk";
const MESSAGE_SECRETS_LABEL: &[u8] = b"MessageSecrets";

impl StorageProvider<CURRENT_VERSION> for DbStorage {
  type Error = StoreErr;

  fn queue_proposal<
    GroupId: traits::GroupId<CURRENT_VERSION>,
    ProposalRef: traits::ProposalRef<CURRENT_VERSION>,
    QueuedProposal: traits::QueuedProposal<CURRENT_VERSION>,
  >(
    &self,
    group_id: &GroupId,
    proposal_ref: &ProposalRef,
    proposal: &QueuedProposal,
  ) -> Result<(), Self::Error> {
    // write proposal to key (group_id, proposal_ref)
    self.write(
      QUEUED_PROPOSAL_LABEL,
      &serde_json::to_vec(&(group_id, proposal_ref))?,
      serde_json::to_vec(proposal)?,
    )?;

    // update proposal list for group_id
    self.append(
      PROPOSAL_QUEUE_REFS_LABEL,
      &serde_json::to_vec(group_id)?,
      serde_json::to_vec(proposal_ref)?,
    )
  }

  fn write_tree<
    GroupId: traits::GroupId<CURRENT_VERSION>,
    TreeSync: traits::TreeSync<CURRENT_VERSION>,
  >(
    &self,
    group_id: &GroupId,
    tree: &TreeSync,
  ) -> Result<(), Self::Error> {
    self.write(
      TREE_LABEL,
      &serde_json::to_vec(&group_id)?,
      serde_json::to_vec(&tree)?,
    )
  }

  fn write_interim_transcript_hash<
    GroupId: traits::GroupId<CURRENT_VERSION>,
    InterimTranscriptHash: traits::InterimTranscriptHash<CURRENT_VERSION>,
  >(
    &self,
    group_id: &GroupId,
    interim_transcript_hash: &InterimTranscriptHash,
  ) -> Result<(), Self::Error> {
    self.write(
      INTERIM_TRANSCRIPT_HASH_LABEL,
      &serde_json::to_vec(&group_id)?,
      serde_json::to_vec(&interim_transcript_hash)?,
    )
  }

  fn write_context<
    GroupId: traits::GroupId<CURRENT_VERSION>,
    GroupContext: traits::GroupContext<CURRENT_VERSION>,
  >(
    &self,
    group_id: &GroupId,
    group_context: &GroupContext,
  ) -> Result<(), Self::Error> {
    self.write(
      GROUP_CONTEXT_LABEL,
      &serde_json::to_vec(&group_id)?,
      serde_json::to_vec(&group_context)?,
    )
  }

  fn write_confirmation_tag<
    GroupId: traits::GroupId<CURRENT_VERSION>,
    ConfirmationTag: traits::ConfirmationTag<CURRENT_VERSION>,
  >(
    &self,
    group_id: &GroupId,
    confirmation_tag: &ConfirmationTag,
  ) -> Result<(), Self::Error> {
    self.write(
      CONFIRMATION_TAG_LABEL,
      &serde_json::to_vec(&group_id)?,
      serde_json::to_vec(&confirmation_tag)?,
    )
  }

  fn write_signature_key_pair<
    SignaturePublicKey: traits::SignaturePublicKey<CURRENT_VERSION>,
    SignatureKeyPair: traits::SignatureKeyPair<CURRENT_VERSION>,
  >(
    &self,
    public_key: &SignaturePublicKey,
    signature_key_pair: &SignatureKeyPair,
  ) -> Result<(), Self::Error> {
    self.write(
      SIGNATURE_KEY_PAIR_LABEL,
      &serde_json::to_vec(&public_key)?,
      serde_json::to_vec(&signature_key_pair)?,
    )
  }

  fn queued_proposal_refs<
    GroupId: traits::GroupId<CURRENT_VERSION>,
    ProposalRef: traits::ProposalRef<CURRENT_VERSION>,
  >(
    &self,
    group_id: &GroupId,
  ) -> Result<Vec<ProposalRef>, Self::Error> {
    self.read_list(PROPOSAL_QUEUE_REFS_LABEL, &serde_json::to_vec(group_id)?)
  }

  fn queued_proposals<
    GroupId: traits::GroupId<CURRENT_VERSION>,
    ProposalRef: traits::ProposalRef<CURRENT_VERSION>,
    QueuedProposal: traits::QueuedProposal<CURRENT_VERSION>,
  >(
    &self,
    group_id: &GroupId,
  ) -> Result<Vec<(ProposalRef, QueuedProposal)>, Self::Error> {
    let refs: Vec<ProposalRef> =
      self.read_list(PROPOSAL_QUEUE_REFS_LABEL, &serde_json::to_vec(group_id)?)?;

    refs
      .into_iter()
      .map(|proposal_ref| -> Result<_, _> {
        let key = (group_id, &proposal_ref);
        let key = serde_json::to_vec(&key)?;

        let proposal = self.read(QUEUED_PROPOSAL_LABEL, &key)?.unwrap();
        Ok((proposal_ref, proposal))
      })
      .collect::<Result<Vec<_>, _>>()
  }

  fn tree<
    GroupId: traits::GroupId<CURRENT_VERSION>,
    TreeSync: traits::TreeSync<CURRENT_VERSION>,
  >(
    &self,
    group_id: &GroupId,
  ) -> Result<Option<TreeSync>, Self::Error> {
    self.read(TREE_LABEL, &serde_json::to_vec(group_id)?)
  }

  fn group_context<
    GroupId: traits::GroupId<CURRENT_VERSION>,
    GroupContext: traits::GroupContext<CURRENT_VERSION>,
  >(
    &self,
    group_id: &GroupId,
  ) -> Result<Option<GroupContext>, Self::Error> {
    self.read(GROUP_CONTEXT_LABEL, &serde_json::to_vec(group_id)?)
  }

  fn interim_transcript_hash<
    GroupId: traits::GroupId<CURRENT_VERSION>,
    InterimTranscriptHash: traits::InterimTranscriptHash<CURRENT_VERSION>,
  >(
    &self,
    group_id: &GroupId,
  ) -> Result<Option<InterimTranscriptHash>, Self::Error> {
    self.read(
      INTERIM_TRANSCRIPT_HASH_LABEL,
      &serde_json::to_vec(group_id)?,
    )
  }

  fn confirmation_tag<
    GroupId: traits::GroupId<CURRENT_VERSION>,
    ConfirmationTag: traits::ConfirmationTag<CURRENT_VERSION>,
  >(
    &self,
    group_id: &GroupId,
  ) -> Result<Option<ConfirmationTag>, Self::Error> {
    self.read(CONFIRMATION_TAG_LABEL, &serde_json::to_vec(group_id)?)
  }

  fn signature_key_pair<
    SignaturePublicKey: traits::SignaturePublicKey<CURRENT_VERSION>,
    SignatureKeyPair: traits::SignatureKeyPair<CURRENT_VERSION>,
  >(
    &self,
    public_key: &SignaturePublicKey,
  ) -> Result<Option<SignatureKeyPair>, Self::Error> {
    self.read(SIGNATURE_KEY_PAIR_LABEL, &serde_json::to_vec(public_key)?)
  }

  fn write_key_package<
    HashReference: traits::HashReference<CURRENT_VERSION>,
    KeyPackage: traits::KeyPackage<CURRENT_VERSION>,
  >(
    &self,
    hash_ref: &HashReference,
    key_package: &KeyPackage,
  ) -> Result<(), Self::Error> {
    self.write(
      KEY_PACKAGE_LABEL,
      &serde_json::to_vec(&hash_ref)?,
      serde_json::to_vec(&key_package)?,
    )
  }

  fn write_psk<
    PskId: traits::PskId<CURRENT_VERSION>,
    PskBundle: traits::PskBundle<CURRENT_VERSION>,
  >(
    &self,
    psk_id: &PskId,
    psk: &PskBundle,
  ) -> Result<(), Self::Error> {
    self.write(
      PSK_LABEL,
      &serde_json::to_vec(&psk_id)?,
      serde_json::to_vec(&psk)?,
    )
  }

  fn write_encryption_key_pair<
    EncryptionKey: traits::EncryptionKey<CURRENT_VERSION>,
    HpkeKeyPair: traits::HpkeKeyPair<CURRENT_VERSION>,
  >(
    &self,
    public_key: &EncryptionKey,
    key_pair: &HpkeKeyPair,
  ) -> Result<(), Self::Error> {
    self.write(
      ENCRYPTION_KEY_PAIR_LABEL,
      &serde_json::to_vec(public_key)?,
      serde_json::to_vec(key_pair)?,
    )
  }

  fn key_package<
    KeyPackageRef: traits::HashReference<CURRENT_VERSION>,
    KeyPackage: traits::KeyPackage<CURRENT_VERSION>,
  >(
    &self,
    hash_ref: &KeyPackageRef,
  ) -> Result<Option<KeyPackage>, Self::Error> {
    self.read(KEY_PACKAGE_LABEL, &serde_json::to_vec(&hash_ref)?)
  }

  fn psk<PskBundle: traits::PskBundle<CURRENT_VERSION>, PskId: traits::PskId<CURRENT_VERSION>>(
    &self,
    psk_id: &PskId,
  ) -> Result<Option<PskBundle>, Self::Error> {
    self.read(PSK_LABEL, &serde_json::to_vec(&psk_id)?)
  }

  fn encryption_key_pair<
    HpkeKeyPair: traits::HpkeKeyPair<CURRENT_VERSION>,
    EncryptionKey: traits::EncryptionKey<CURRENT_VERSION>,
  >(
    &self,
    public_key: &EncryptionKey,
  ) -> Result<Option<HpkeKeyPair>, Self::Error> {
    self.read(ENCRYPTION_KEY_PAIR_LABEL, &serde_json::to_vec(public_key)?)
  }

  fn delete_signature_key_pair<SignaturePublicKeuy: traits::SignaturePublicKey<CURRENT_VERSION>>(
    &self,
    public_key: &SignaturePublicKeuy,
  ) -> Result<(), Self::Error> {
    self.delete(SIGNATURE_KEY_PAIR_LABEL, &serde_json::to_vec(public_key)?)
  }

  fn delete_encryption_key_pair<EncryptionKey: traits::EncryptionKey<CURRENT_VERSION>>(
    &self,
    public_key: &EncryptionKey,
  ) -> Result<(), Self::Error> {
    self.delete(ENCRYPTION_KEY_PAIR_LABEL, &serde_json::to_vec(&public_key)?)
  }

  fn delete_key_package<KeyPackageRef: traits::HashReference<CURRENT_VERSION>>(
    &self,
    hash_ref: &KeyPackageRef,
  ) -> Result<(), Self::Error> {
    self.delete(KEY_PACKAGE_LABEL, &serde_json::to_vec(&hash_ref)?)
  }

  fn delete_psk<PskKey: traits::PskId<CURRENT_VERSION>>(
    &self,
    psk_id: &PskKey,
  ) -> Result<(), Self::Error> {
    self.delete(PSK_LABEL, &serde_json::to_vec(&psk_id)?)
  }

  fn group_state<
    GroupState: traits::GroupState<CURRENT_VERSION>,
    GroupId: traits::GroupId<CURRENT_VERSION>,
  >(
    &self,
    group_id: &GroupId,
  ) -> Result<Option<GroupState>, Self::Error> {
    self.read(GROUP_STATE_LABEL, &serde_json::to_vec(&group_id)?)
  }

  fn write_group_state<
    GroupState: traits::GroupState<CURRENT_VERSION>,
    GroupId: traits::GroupId<CURRENT_VERSION>,
  >(
    &self,
    group_id: &GroupId,
    group_state: &GroupState,
  ) -> Result<(), Self::Error> {
    self.write(
      GROUP_STATE_LABEL,
      &serde_json::to_vec(group_id)?,
      serde_json::to_vec(group_state)?,
    )
  }

  fn delete_group_state<GroupId: traits::GroupId<CURRENT_VERSION>>(
    &self,
    group_id: &GroupId,
  ) -> Result<(), Self::Error> {
    self.delete(GROUP_STATE_LABEL, &serde_json::to_vec(group_id)?)
  }

  fn message_secrets<
    GroupId: traits::GroupId<CURRENT_VERSION>,
    MessageSecrets: traits::MessageSecrets<CURRENT_VERSION>,
  >(
    &self,
    group_id: &GroupId,
  ) -> Result<Option<MessageSecrets>, Self::Error> {
    self.read(MESSAGE_SECRETS_LABEL, &serde_json::to_vec(group_id)?)
  }

  fn write_message_secrets<
    GroupId: traits::GroupId<CURRENT_VERSION>,
    MessageSecrets: traits::MessageSecrets<CURRENT_VERSION>,
  >(
    &self,
    group_id: &GroupId,
    message_secrets: &MessageSecrets,
  ) -> Result<(), Self::Error> {
    self.write(
      MESSAGE_SECRETS_LABEL,
      &serde_json::to_vec(group_id)?,
      serde_json::to_vec(message_secrets)?,
    )
  }

  fn delete_message_secrets<GroupId: traits::GroupId<CURRENT_VERSION>>(
    &self,
    group_id: &GroupId,
  ) -> Result<(), Self::Error> {
    self.delete(MESSAGE_SECRETS_LABEL, &serde_json::to_vec(group_id)?)
  }

  fn resumption_psk_store<
    GroupId: traits::GroupId<CURRENT_VERSION>,
    ResumptionPskStore: traits::ResumptionPskStore<CURRENT_VERSION>,
  >(
    &self,
    group_id: &GroupId,
  ) -> Result<Option<ResumptionPskStore>, Self::Error> {
    self.read(RESUMPTION_PSK_STORE_LABEL, &serde_json::to_vec(group_id)?)
  }

  fn write_resumption_psk_store<
    GroupId: traits::GroupId<CURRENT_VERSION>,
    ResumptionPskStore: traits::ResumptionPskStore<CURRENT_VERSION>,
  >(
    &self,
    group_id: &GroupId,
    resumption_psk_store: &ResumptionPskStore,
  ) -> Result<(), Self::Error> {
    self.write(
      RESUMPTION_PSK_STORE_LABEL,
      &serde_json::to_vec(group_id)?,
      serde_json::to_vec(resumption_psk_store)?,
    )
  }

  fn delete_all_resumption_psk_secrets<GroupId: traits::GroupId<CURRENT_VERSION>>(
    &self,
    group_id: &GroupId,
  ) -> Result<(), Self::Error> {
    self.delete(RESUMPTION_PSK_STORE_LABEL, &serde_json::to_vec(group_id)?)
  }

  fn own_leaf_index<
    GroupId: traits::GroupId<CURRENT_VERSION>,
    LeafNodeIndex: traits::LeafNodeIndex<CURRENT_VERSION>,
  >(
    &self,
    group_id: &GroupId,
  ) -> Result<Option<LeafNodeIndex>, Self::Error> {
    self.read(OWN_LEAF_NODE_INDEX_LABEL, &serde_json::to_vec(group_id)?)
  }

  fn write_own_leaf_index<
    GroupId: traits::GroupId<CURRENT_VERSION>,
    LeafNodeIndex: traits::LeafNodeIndex<CURRENT_VERSION>,
  >(
    &self,
    group_id: &GroupId,
    own_leaf_index: &LeafNodeIndex,
  ) -> Result<(), Self::Error> {
    self.write(
      OWN_LEAF_NODE_INDEX_LABEL,
      &serde_json::to_vec(group_id)?,
      serde_json::to_vec(own_leaf_index)?,
    )
  }

  fn delete_own_leaf_index<GroupId: traits::GroupId<CURRENT_VERSION>>(
    &self,
    group_id: &GroupId,
  ) -> Result<(), Self::Error> {
    self.delete(OWN_LEAF_NODE_INDEX_LABEL, &serde_json::to_vec(group_id)?)
  }

  fn group_epoch_secrets<
    GroupId: traits::GroupId<CURRENT_VERSION>,
    GroupEpochSecrets: traits::GroupEpochSecrets<CURRENT_VERSION>,
  >(
    &self,
    group_id: &GroupId,
  ) -> Result<Option<GroupEpochSecrets>, Self::Error> {
    self.read(EPOCH_SECRETS_LABEL, &serde_json::to_vec(group_id)?)
  }

  fn write_group_epoch_secrets<
    GroupId: traits::GroupId<CURRENT_VERSION>,
    GroupEpochSecrets: traits::GroupEpochSecrets<CURRENT_VERSION>,
  >(
    &self,
    group_id: &GroupId,
    group_epoch_secrets: &GroupEpochSecrets,
  ) -> Result<(), Self::Error> {
    self.write(
      EPOCH_SECRETS_LABEL,
      &serde_json::to_vec(group_id)?,
      serde_json::to_vec(group_epoch_secrets)?,
    )
  }

  fn delete_group_epoch_secrets<GroupId: traits::GroupId<CURRENT_VERSION>>(
    &self,
    group_id: &GroupId,
  ) -> Result<(), Self::Error> {
    self.delete(EPOCH_SECRETS_LABEL, &serde_json::to_vec(group_id)?)
  }

  fn write_encryption_epoch_key_pairs<
    GroupId: traits::GroupId<CURRENT_VERSION>,
    EpochKey: traits::EpochKey<CURRENT_VERSION>,
    HpkeKeyPair: traits::HpkeKeyPair<CURRENT_VERSION>,
  >(
    &self,
    group_id: &GroupId,
    epoch: &EpochKey,
    leaf_index: u32,
    key_pairs: &[HpkeKeyPair],
  ) -> Result<(), Self::Error> {
    self.write(
      EPOCH_KEY_PAIRS_LABEL,
      &epoch_key_pairs_id(group_id, epoch, leaf_index)?,
      serde_json::to_vec(key_pairs)?,
    )
  }

  fn encryption_epoch_key_pairs<
    GroupId: traits::GroupId<CURRENT_VERSION>,
    EpochKey: traits::EpochKey<CURRENT_VERSION>,
    HpkeKeyPair: traits::HpkeKeyPair<CURRENT_VERSION>,
  >(
    &self,
    group_id: &GroupId,
    epoch: &EpochKey,
    leaf_index: u32,
  ) -> Result<Vec<HpkeKeyPair>, Self::Error> {
    self.read_list(
      EPOCH_KEY_PAIRS_LABEL,
      &epoch_key_pairs_id(group_id, epoch, leaf_index)?,
    )
  }

  fn delete_encryption_epoch_key_pairs<
    GroupId: traits::GroupId<CURRENT_VERSION>,
    EpochKey: traits::EpochKey<CURRENT_VERSION>,
  >(
    &self,
    group_id: &GroupId,
    epoch: &EpochKey,
    leaf_index: u32,
  ) -> Result<(), Self::Error> {
    self.delete(
      EPOCH_KEY_PAIRS_LABEL,
      &epoch_key_pairs_id(group_id, epoch, leaf_index)?,
    )
  }

  fn clear_proposal_queue<
    GroupId: traits::GroupId<CURRENT_VERSION>,
    ProposalRef: traits::ProposalRef<CURRENT_VERSION>,
  >(
    &self,
    group_id: &GroupId,
  ) -> Result<(), Self::Error> {
    // Get all proposal refs for this group.
    let proposal_refs: Vec<ProposalRef> =
      self.read_list(PROPOSAL_QUEUE_REFS_LABEL, &serde_json::to_vec(group_id)?)?;

    // Delete all proposals.
    for proposal_ref in proposal_refs {
      self.delete(
        QUEUED_PROPOSAL_LABEL,
        &serde_json::to_vec(&(group_id, proposal_ref))?,
      )?;
    }

    // Delete the proposal refs from the store.
    self.delete(PROPOSAL_QUEUE_REFS_LABEL, &serde_json::to_vec(&group_id)?)
  }

  fn mls_group_join_config<
    GroupId: traits::GroupId<CURRENT_VERSION>,
    MlsGroupJoinConfig: traits::MlsGroupJoinConfig<CURRENT_VERSION>,
  >(
    &self,
    group_id: &GroupId,
  ) -> Result<Option<MlsGroupJoinConfig>, Self::Error> {
    self.read(JOIN_CONFIG_LABEL, &serde_json::to_vec(group_id)?)
  }

  fn write_mls_join_config<
    GroupId: traits::GroupId<CURRENT_VERSION>,
    MlsGroupJoinConfig: traits::MlsGroupJoinConfig<CURRENT_VERSION>,
  >(
    &self,
    group_id: &GroupId,
    config: &MlsGroupJoinConfig,
  ) -> Result<(), Self::Error> {
    self.write(
      JOIN_CONFIG_LABEL,
      &serde_json::to_vec(group_id)?,
      serde_json::to_vec(config)?,
    )
  }

  fn own_leaf_nodes<
    GroupId: traits::GroupId<CURRENT_VERSION>,
    LeafNode: traits::LeafNode<CURRENT_VERSION>,
  >(
    &self,
    group_id: &GroupId,
  ) -> Result<Vec<LeafNode>, Self::Error> {
    self.read_list(OWN_LEAF_NODES_LABEL, &serde_json::to_vec(group_id)?)
  }

  fn append_own_leaf_node<
    GroupId: traits::GroupId<CURRENT_VERSION>,
    LeafNode: traits::LeafNode<CURRENT_VERSION>,
  >(
    &self,
    group_id: &GroupId,
    leaf_node: &LeafNode,
  ) -> Result<(), Self::Error> {
    self.append(
      OWN_LEAF_NODES_LABEL,
      &serde_json::to_vec(group_id)?,
      serde_json::to_vec(leaf_node)?,
    )
  }

  fn delete_own_leaf_nodes<GroupId: traits::GroupId<CURRENT_VERSION>>(
    &self,
    group_id: &GroupId,
  ) -> Result<(), Self::Error> {
    self.delete(OWN_LEAF_NODES_LABEL, &serde_json::to_vec(group_id)?)
  }

  fn delete_group_config<GroupId: traits::GroupId<CURRENT_VERSION>>(
    &self,
    group_id: &GroupId,
  ) -> Result<(), Self::Error> {
    self.delete(JOIN_CONFIG_LABEL, &serde_json::to_vec(group_id)?)
  }

  fn delete_tree<GroupId: traits::GroupId<CURRENT_VERSION>>(
    &self,
    group_id: &GroupId,
  ) -> Result<(), Self::Error> {
    self.delete(TREE_LABEL, &serde_json::to_vec(group_id)?)
  }

  fn delete_confirmation_tag<GroupId: traits::GroupId<CURRENT_VERSION>>(
    &self,
    group_id: &GroupId,
  ) -> Result<(), Self::Error> {
    self.delete(CONFIRMATION_TAG_LABEL, &serde_json::to_vec(group_id)?)
  }

  fn delete_context<GroupId: traits::GroupId<CURRENT_VERSION>>(
    &self,
    group_id: &GroupId,
  ) -> Result<(), Self::Error> {
    self.delete(GROUP_CONTEXT_LABEL, &serde_json::to_vec(group_id)?)
  }

  fn delete_interim_transcript_hash<GroupId: traits::GroupId<CURRENT_VERSION>>(
    &self,
    group_id: &GroupId,
  ) -> Result<(), Self::Error> {
    self.delete(
      INTERIM_TRANSCRIPT_HASH_LABEL,
      &serde_json::to_vec(group_id)?,
    )
  }

  fn remove_proposal<
    GroupId: traits::GroupId<CURRENT_VERSION>,
    ProposalRef: traits::ProposalRef<CURRENT_VERSION>,
  >(
    &self,
    group_id: &GroupId,
    proposal_ref: &ProposalRef,
  ) -> Result<(), Self::Error> {
    self.remove_item(
      PROPOSAL_QUEUE_REFS_LABEL,
      &serde_json::to_vec(group_id)?,
      &serde_json::to_vec(proposal_ref)?,
    )?;

    self.delete(
      QUEUED_PROPOSAL_LABEL,
      &serde_json::to_vec(&(group_id, proposal_ref))?,
    )
  }
}
