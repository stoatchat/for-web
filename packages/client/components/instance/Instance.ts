import { Navigator } from "@solidjs/router";
import { Accessor, createMemo, createSignal } from "solid-js";

import { CONFIGURATION } from "@revolt/common";
import { AppConfig, STOAT_HOST } from "@revolt/common/lib/env";
import { Client, UserLimits } from "@stoat/lib";

import { DefaultHost } from ".";

const R_RelPath = /^\/i\/[^/]+/;

export default class Instance {
  /** Undefined on default host */
  readonly host?: string;
  readonly origin: string;
  readonly isStoat: boolean;
  readonly #nav;

  readonly apiUrl: string;
  readonly mediaUrl: string;
  readonly proxyUrl: string;
  /** Gifbox server origin */
  readonly gifboxUrl: string;
  /** Gifbox API key; when unset, the Stoat picker API is used */
  readonly gifboxApiKey: string | undefined;

  /** Wordmark SVG content */
  wordmark!: string;

  #cli;
  #setCli;
  #firstInit = true;
  readonly config;

  //Instead of these, use the reactive limits accessor below when possible
  readonly globalLimits;
  readonly baseLimits;

  /** Current enforced limits based on user type */
  readonly limits!: Accessor<UserLimits>;

  /** Trip immediate PermanentError on load if set */
  globalError?: unknown;

  constructor(appCfg: AppConfig, cli: Client, host: string, nav: Navigator) {
    const apiCfg = cli.configuration!;
    const [getCli, setCli] = createSignal(cli);
    this.#cli = getCli;
    this.#setCli = setCli;

    //Endpoints
    this.apiUrl = appCfg.api;
    this.mediaUrl = apiCfg.features.autumn.url;
    this.proxyUrl = apiCfg.features.january.url;
    this.gifboxUrl = CONFIGURATION.DEV_GIFBOX_URL || "https://rpc.gifbox.me";
    this.gifboxApiKey = CONFIGURATION.GIFBOX_API_KEY || undefined;

    //Features
    this.config = apiCfg;
    this.globalLimits = apiCfg.features.limits.global;
    this.baseLimits = apiCfg.features.limits.new_user;

    this.host = host || undefined;
    if (!host) host = DefaultHost;

    const hostUrl = new URL(`https://${host}`);
    this.origin = hostUrl.origin;
    this.isStoat = host === STOAT_HOST;
    this.#nav = nav;
  }

  /** Note: This is slightly risky- If you import with const braces, eg. `const { client } = useInstance()`,
   * it won't be reactive. `useClient()` is preferred to avoid ambiguity. */
  get client(): Client {
    return this.#cli();
  }

  /** Initialize reactive vars; must be called in reactive scope */
  _init() {
    //@ts-expect-error set readonly
    this.limits = createMemo(() => this.client.limits ?? this.baseLimits);
  }

  /** Prepend a relative path with instance base URL
   * @param absPath Get path component relative to base
   * @param base Defaults to this instance's host
   */
  href(path: string, absPath?: boolean, base = this.host) {
    return (
      (absPath ? "" : this.origin) +
      (absPath && base ? `/i/${base}` : "") +
      path
    );
  }

  /** Convert path to relative form, stripping instance prefix (if any)
   * @param path Defaults to `location.pathname` (non-reactive,
   * try `useLocation().pathname` if you need reactivity)
   */
  static relPath = (path = location.pathname) =>
    path.replace(R_RelPath, "") || "/";

  /** Switch to a new instance and redirect the client */
  switchTo(host: string) {
    this.#nav(this.href(Instance.relPath(), true, host));
  }

  /** Create a new Stoat.js client, disposing the old one */
  newClient() {
    //Reuse initial client for first login only
    if (this.#firstInit) {
      this.#firstInit = false;
      return this.client;
    }

    this.client.dispose();

    this.#setCli(_newClient(this.apiUrl));
    return this.client;
  }
}

type Config = NonNullable<Client["configuration"]>;

export function _initMock(cli: Client) {
  const limits: Config["features"]["limits"]["default"] = {
    outgoing_friend_requests: 0,
    bots: 0,
    message_length: 0,
    message_attachments: 0,
    servers: 0,
    voice_quality: 0,
    video: false,
    video_resolution: [],
    video_aspect_ratio: [],
    file_upload_size_limits: {},
  };

  cli.setConfig({
    stoat: "",
    revolt: "",
    features: {
      email: false,
      invite_only: false,
      captcha: { enabled: false, key: "" },
      autumn: { enabled: false, url: "" },
      january: { enabled: false, url: "" },
      livekit: { enabled: false, nodes: [] },
      limits: {
        global: {
          group_size: 0,
          message_embeds: 0,
          message_replies: 0,
          message_reactions: 0,
          server_emoji: 0,
          server_roles: 0,
          server_channels: 0,
          body_limit_size: 0,
          restrict_server_creation: [],
          new_user_hours: 0,
          max_invite_duration_days: 0,
        },
        new_user: limits,
        default: limits,
      },
      legal_links: {} as Config["features"]["legal_links"],
      assets: "",
    },
    ws: "",
    app: "",
    vapid: "",
  });
}

export function _newClient(apiUrl: string) {
  const cli = new Client({
    baseURL: apiUrl,
    autoReconnect: false,
    syncUnreads: true,
    debug: import.meta.env.DEV,
  });

  //Init client with env overrides
  cli
    .initConfig((config) => {
      if (cli.options.baseURL === CONFIGURATION.DEFAULT_API_URL) {
        if (CONFIGURATION.DEV_WS_URL) config.ws = CONFIGURATION.DEV_WS_URL;
        if (CONFIGURATION.DEV_MEDIA_URL)
          config.features.autumn.url = CONFIGURATION.DEV_MEDIA_URL;
        if (CONFIGURATION.DEV_PROXY_URL)
          config.features.january.url = CONFIGURATION.DEV_PROXY_URL;
      }
    })
    .catch(() => _initMock(cli));

  return cli;
}
