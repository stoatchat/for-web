/// <reference lib="webworker" />

import localforage from "localforage";
import { API } from "stoat.js";
import { decodeTime } from "ulid";

import { CONFIGURATION } from "@revolt/common";
import { Session, TypeAuth } from "@revolt/state/stores/Auth";

declare let self: ServiceWorkerGlobalScope;

interface ChannelPartial {
  _id: string;
  channel_type: string;
  name?: string;
}

interface MessagePartial {
  _id: string;
}

interface StoatPushNotification {
  title?: string;
  author?: string;
  body: string;
  icon?: string;
  channel?: ChannelPartial;
  message: MessagePartial;
  url?: string;
}

interface TypeCache {
  unreads?: API.ChannelUnread[];
  unreadTime: number;
}

/** Time before unread fetch is stale (2 min) */
const UnreadStale = 120000;

const scope = new URL(self.registration.scope),
  badgePath = new URL("../assets/web/monochrome.svg", scope).pathname,
  root = scope.origin,
  userId = scope.pathname.slice(scope.pathname.lastIndexOf("@") + 1, -1),
  db = localforage.createInstance({ storeName: "global" });

let waitLoad: Promise<void> | null, session: Session, cache: TypeCache;

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  if (typeof event.notification.data === "string") {
    event.waitUntil(self.clients.openWindow(event.notification.data));
  }
});

self.addEventListener("push", (event) => {
  if (!event.data) return;
  const notif: StoatPushNotification = JSON.parse(event.data.text());

  event.waitUntil(
    (async () => {
      if (
        !notif.channel ||
        (await isUnread(notif.channel._id, notif.message._id))
      )
        await showNotification(notif);
    })(),
  );
});

/** Show push notification */
async function showNotification(notif: StoatPushNotification) {
  notif.title ||= notif.channel
    ? notif.channel.channel_type === "DirectMessage"
      ? notif.author || "Stoat"
      : `${notif.author} in ${notif.channel.name}`
    : "Stoat";

  //Redirect instance URL
  const url = notif.url && new URL(notif.url);
  notif.url = `${root}${url ? `/i/${url.host}${url.pathname}/` : "/app"}#uid=${userId}`;

  await self.registration.showNotification(notif.title, {
    icon: notif.icon,
    body: notif.body,
    data: notif.url,
    timestamp: decodeTime(notif.message._id),
    badge: badgePath,
  } as never);
}

/** True if message is unread */
async function isUnread(chanId: string, msgId: string) {
  try {
    await loadDB();
    if (!session.token) return true;

    //Load unreads
    const time = Date.now();
    if (!cache.unreads || time - cache.unreadTime > UnreadStale) {
      cache.unreads = await fetchUnreads();
      cache.unreadTime = time;
      db.setItem("cache", cache);
    }

    //Check if newer
    const unread = cache.unreads.find((u) => u._id.channel === chanId);
    return unread && msgId > unread.last_id!;
  } catch (e) {
    console.error(e);
    return true;
  }
}

/** Fetch unreads list */
async function fetchUnreads() {
  const req: RequestInit = { headers: { "x-session-token": session.token } };
  const res = await fetch(CONFIGURATION.DEFAULT_API_URL + "/sync/unreads", req);
  if (!res.ok) throw "HTTP Error " + res.status;
  return (await res.json()) as API.ChannelUnread[];
}

/** Wait for DB to load*/
async function loadDB() {
  if (waitLoad) return waitLoad;
  return (waitLoad = (async () => {
    try {
      //Get token
      const auth = (await db.getItem("auth")) as TypeAuth;
      if (auth.session) auth.saved.push(auth.session);
      session = auth.saved.find((s) => s.userId === userId)!;
      if (!session) throw `Session for @${userId} not found`;

      //Load cache
      cache = (await db.getItem("cache")) || ({} as TypeCache);
      cache.unreadTime ||= 0;

      const time = Date.now();
      if (!cache.unreads || time - cache.unreadTime > UnreadStale) {
        delete cache.unreads;
        cache.unreadTime = 0;
        db.setItem("cache", cache);
      }
    } catch (e) {
      waitLoad = null;
      throw e;
    }
  })());
}
