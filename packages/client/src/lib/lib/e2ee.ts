import init, {
  Group,
  Identity,
  KeyPackage,
  Provider,
  RatchetTree,
} from "../../../wasm/pkg/mls.js";

const NonceLen = 12;
const MsgEncoder = new TextEncoder();
const MsgDecoder = new TextDecoder();
const hasTransfer = "transfer" in ArrayBuffer.prototype;

export const enum EncErrType {
  BAD_ID = "bad_id",
  MLS = "mls",
}

export class EncryptError extends Error {
  type: "EncryptError";
  name: EncErrType;

  constructor(name: EncErrType, err?: unknown) {
    super();
    this.type = "EncryptError";
    this.name = name;
    this.cause = err;
  }
}

/** Represents a user session's cryptographic identity

TODO We want to allow the server to revoke user sessions but only the user can approve new ones
*/
export class CryptoUser {
  readonly provider: Provider;
  readonly ident: Identity;
  // readonly storeKey;
  // readonly backupKey;

  private constructor(p: Provider, i: Identity) {
    this.provider = p;
    this.ident = i;
  }

  /** Create identity or load from disk if it exists */
  static async new(userId: string, sesId: string) {
    if (userId.length !== 26 || sesId.length !== 26)
      throw new EncryptError(EncErrType.BAD_ID);
    try {
      const provider = await Provider.get("@" + userId + sesId);
      return new CryptoUser(provider, new Identity(provider, userId + sesId));
    } catch (e) {
      throw new EncryptError(EncErrType.MLS, e);
      //TODO Ensure delete table from IndexedDB if new & failed
    }
  }

  /** Get public KeyPackage */
  getPubKey() {
    return this.ident.key_package;
  }
}

//@ts-expect-error TODO aaaaaa
window.e2ee = {
  init,
  Group,
  Identity,
  KeyPackage,
  Provider,
  RatchetTree,
  CryptoUser,
};

/** Generate keys for this user session */
export async function genUserKey(userId: string, sessionId: string) {
  //Ensure startup entropy
  crypto.getRandomValues(new Uint8Array(32));

  return await CryptoUser.new(userId, sessionId);
}

/** Load UserKeys from disk */
// export async function loadUserKey(key: Uint8Array) {
//   return new UserKeys(null, null, key);
// }

/** Generate CryptoKey. ID is used for salt */
async function genCryptoKey(saltId: string, pwd: string): Promise<CryptoKey> {
  const base = await crypto.subtle.importKey(
    "raw",
    MsgEncoder.encode(pwd),
    { name: "PBKDF2" },
    false,
    ["deriveKey"],
  );

  return crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt: crockfordDecode(saltId),
      iterations: 600000, //TODO Is this high enough?
      hash: "SHA-256",
    },
    base,
    { name: Cipher, length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}

//TODO TEMP
export const genKey = genCryptoKey;

/** Cipher used for message encryption */
export const Cipher = "AES-GCM";

/*function test() {
  const alice_provider = new Provider();
  const bob_provider = new Provider();
  const charles_provider = new Provider();

  const alice = new Identity(alice_provider, "alice");
  const bob = new Identity(bob_provider, "bob");
  const charles = new Identity(charles_provider, "charles");

  const chess_club_alice = Group.create_new(
    alice_provider,
    alice,
    "chess club",
  );

  const bob_key_pkg = bob.key_package(bob_provider);
  const charles_key_pkg = charles.key_package(charles_provider);

  console.log("alice: adding bob and building welcome...");
  const add_msgs = chess_club_alice.propose_and_commit_add(
    alice_provider,
    alice,
    bob_key_pkg,
  );

  console.log("alice: committing...");
  chess_club_alice.merge_pending_commit(alice_provider);

  console.log("alice: exporting ratchet tree...");
  const ratchet_tree = chess_club_alice.export_ratchet_tree();

  console.log("bob:   joining...");
  const chess_club_bob = Group.join(
    bob_provider,
    add_msgs.welcome,
    ratchet_tree,
  );

  console.log("alice:   adding charles...");
  const add_msgs_charles = chess_club_alice.propose_and_commit_add(
    alice_provider,
    alice,
    charles_key_pkg,
  );

  console.log("alice: committing...");
  chess_club_alice.merge_pending_commit(alice_provider);

  console.log("bob:   processing alice commit...");
  chess_club_bob.process_message(bob_provider, add_msgs_charles.proposal);
  chess_club_bob.process_message(bob_provider, add_msgs_charles.commit);

  console.log("charles: joining...");
  const chess_club_charles = Group.join(
    charles_provider,
    add_msgs_charles.welcome,
    chess_club_alice.export_ratchet_tree(),
  );

  console.log("alice: sending message to bob...");
  const message = chess_club_alice.create_message(
    alice_provider,
    alice,
    new TextEncoder().encode("hello bob!"),
  );

  const decrypted_message = chess_club_bob.process_message(
    bob_provider,
    message,
  );
  console.log(
    "bob:   decrypted message:",
    new TextDecoder().decode(decrypted_message),
  );

  const decrypted_message_charles = chess_club_charles.process_message(
    charles_provider,
    message,
  );
  console.log(
    "charles: decrypted message:",
    new TextDecoder().decode(decrypted_message_charles),
  );

  console.log("alice: exporting key...");
  const alice_exported_key = chess_club_alice.export_key(
    alice_provider,
    "chess_key",
    new Uint8Array([0x30], 32),
    32,
  );
  console.log(alice_exported_key);

  console.log("bob:   exporting key...");
  const bob_exported_key = chess_club_bob.export_key(
    bob_provider,
    "chess_key",
    new Uint8Array([0x30], 32),
    32,
  );
  console.log(bob_exported_key);

  // if (!compare_bytes(alice_exported_key, bob_exported_key)) {
  //   console.error("expected keys to match, but they dont!");
  // } else {
  //   console.log("success: the keys match!");
  // }
}*/

/**
import init, { greet } from "../wasm/pkg/mls.js";

async function run() {
  // Initialize the WebAssembly binary
  await init();

  // Call your Rust function!
  const message = greet("Developer");
  console.log(message);
}

run();
*/

declare global {
  export interface Uint8ArrayConstructor {
    fromBase64: (s: string) => Uint8Array<ArrayBuffer>;
  }
  export interface Uint8Array {
    toBase64: (
      o?: Partial<{ alphabet: string; omitPadding: boolean }>,
    ) => string;
  }
  export interface ArrayBuffer {
    transfer: (l: number) => ArrayBuffer;
  }
}

/** Generate message nonce for AES encryption */
function genNonce() {
  const iv = new Uint8Array(NonceLen);
  //Protocol version (1 byte)
  iv[0] = 1;
  //Timestamp to ensure uniqueness (6 bytes)
  const ivDate = new BigInt64Array([BigInt(Date.now())]);
  iv.set(new Uint8Array(ivDate.buffer), 1);
  //Random entropy (5 bytes)
  crypto.getRandomValues(iv.subarray(7));
  return iv;
}

/** Encrypt buffer and return in Stoat encryption format */
export async function encrypt(key: CryptoKey, data: BufferSource) {
  const iv = genNonce(),
    buf = await crypto.subtle.encrypt({ name: Cipher, iv }, key, data);

  const nBuf = new Uint8Array(
    hasTransfer
      ? iv.buffer.transfer(NonceLen + buf.byteLength)
      : ((NonceLen + buf.byteLength) as never),
  );
  if (!hasTransfer) nBuf.set(iv);
  nBuf.set(new Uint8Array(buf), NonceLen);
  return nBuf;
}

/** Encrypt text string and return base64 */
export const encryptStr = async (key: CryptoKey, str: string) =>
  new Uint8Array(await encrypt(key, MsgEncoder.encode(str))).toBase64({
    omitPadding: true,
  });

/** Decrypt buffer from Stoat encryption format */
export async function decrypt(key: CryptoKey, data: ArrayBuffer) {
  const iv = new Uint8Array(data, 0, NonceLen);
  //if (iv[0] !== 1) throw new EncryptError("bad_version");
  return crypto.subtle.decrypt(
    { name: Cipher, iv },
    key,
    new Uint8Array(data, NonceLen),
  );
}

/** Decrypt text string from base64 */
export async function decryptStr(key?: CryptoKey, base64?: string) {
  if (!key || !base64) return base64;
  try {
    return MsgDecoder.decode(
      await decrypt(key, Uint8Array.fromBase64(base64).buffer),
    );
  } catch (e) {
    console.error(e);
    return "`[ Decryption Error ]`";
  }
}

//TODO Annoyingly, these are not exported from the ULID library. Should submit a PR to them
const B32_CHARACTERS = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
function crockfordDecode(input: string) {
  input = input.toUpperCase().split("").reverse().join("");
  const output = [];
  let bitsRead = 0,
    buffer = 0;
  for (const c of input) {
    const byte = B32_CHARACTERS.indexOf(c);
    if (byte === -1)
      throw new Error(`Invalid base 32 character found in string: ${c}`);
    buffer |= byte << bitsRead;
    bitsRead += 5;
    while (bitsRead >= 8) {
      output.unshift(buffer & 0xff);
      buffer >>>= 8;
      bitsRead -= 8;
    }
  }
  if (bitsRead >= 5 || buffer > 0) output.unshift(buffer & 0xff);
  return new Uint8Array(output);
}
