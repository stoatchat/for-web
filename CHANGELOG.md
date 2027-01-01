# Changelog

## [0.20.0](https://github.com/stoatchat/for-web/compare/stoat-for-web-v0.19.1...stoat-for-web-v0.20.0) (2027-01-01)


### Features

* custom css core ([#1911](https://github.com/stoatchat/for-web/issues/1911)) ([4de1a49](https://github.com/stoatchat/for-web/commit/4de1a49ab94d82dc97e33ab37879cfe2c96a0e86))
* custom css markdown ([#1914](https://github.com/stoatchat/for-web/issues/1914)) ([588ab16](https://github.com/stoatchat/for-web/commit/588ab16a2d937742214f4dad0e0c28b58f758a20))
* custom css surfaces ([#1912](https://github.com/stoatchat/for-web/issues/1912)) ([36bb7eb](https://github.com/stoatchat/for-web/commit/36bb7eb24761e9931440933b3cb45e663fda7dee))
* managed bot roles and permissions  ([#1787](https://github.com/stoatchat/for-web/issues/1787)) ([b61744b](https://github.com/stoatchat/for-web/commit/b61744b250112a7b55d85ce00e32dd42d50790b5))
* Message controller to help manage message cache memory usage ([#1941](https://github.com/stoatchat/for-web/issues/1941)) ([90a00d1](https://github.com/stoatchat/for-web/commit/90a00d10e1bec2c749c871ea08678af997873f55))


### Bug Fixes

* Don't reload embeds that appear after a date divider ([#1927](https://github.com/stoatchat/for-web/issues/1927)) ([938cfa4](https://github.com/stoatchat/for-web/commit/938cfa439ae41e21d89489bd7649e8d2fd2d8fcd))
* fall back to image/video for special embeds without a player ([#1924](https://github.com/stoatchat/for-web/issues/1924)) ([de28fcd](https://github.com/stoatchat/for-web/commit/de28fcdfeaaae77f07fbd40037be8e420480ad79))
* Few small audio context bugs ([#1921](https://github.com/stoatchat/for-web/issues/1921)) ([9ae488d](https://github.com/stoatchat/for-web/commit/9ae488d6850adbe26c34ab0644f94add78885455))
* **ios:** play Gifbox previews, fix copy file and block Safari's long-press callout ([#1790](https://github.com/stoatchat/for-web/issues/1790)) ([4966c6b](https://github.com/stoatchat/for-web/commit/4966c6b9b617397cf1e89562bd50282b8df66ee5))
* Make timestamps render in locale, or 24hr/12hr time setting ([#1943](https://github.com/stoatchat/for-web/issues/1943)) ([0b81f3f](https://github.com/stoatchat/for-web/commit/0b81f3fdeeee7e47942d6fe3470f1d5e49b452a1))
* Make virtual container width a class instead of inline styling ([#1942](https://github.com/stoatchat/for-web/issues/1942)) ([1c8e119](https://github.com/stoatchat/for-web/commit/1c8e1193ce565a7c989120453c3cafb4043ad989))
* No error in console when editing a user ([#1949](https://github.com/stoatchat/for-web/issues/1949)) ([016c8ee](https://github.com/stoatchat/for-web/commit/016c8eefff8b724fe80d1ca901b9136700d6d4ff))
* Pin lezer to prevent codemirror crash ([#1950](https://github.com/stoatchat/for-web/issues/1950)) ([679627c](https://github.com/stoatchat/for-web/commit/679627c824b780d4eabb2c76686b062d1af07875))
* Remove group spacing from trailing messages ([#1932](https://github.com/stoatchat/for-web/issues/1932)) ([958921c](https://github.com/stoatchat/for-web/commit/958921cf1e2e7bb73ee74fd51f362cf052e00a99))
* Restore newline visibility in embeds ([#1929](https://github.com/stoatchat/for-web/issues/1929)) ([8470299](https://github.com/stoatchat/for-web/commit/8470299be770289ac9ebb59be2bf7536c6992ae8))
* Sending a message to a DM always brings it up ([#1957](https://github.com/stoatchat/for-web/issues/1957)) ([1c97a61](https://github.com/stoatchat/for-web/commit/1c97a61df167d55ee7069a35253ed647a2e41592))
* some embed links fail to be called properly. ([de28fcd](https://github.com/stoatchat/for-web/commit/de28fcdfeaaae77f07fbd40037be8e420480ad79))
* Titlebar doesn't duplicate now ([#1945](https://github.com/stoatchat/for-web/issues/1945)) ([57037da](https://github.com/stoatchat/for-web/commit/57037dab7570c66eb9b505c6e8dd9829875239c5))
* titlebar update indicator bleeding through on web ([#1920](https://github.com/stoatchat/for-web/issues/1920)) ([1ed6f2b](https://github.com/stoatchat/for-web/commit/1ed6f2bc3e5303f78c98092b0049005638ccf4d2))
* **ui:** use M3 inverse surface colours for tooltips ([#1931](https://github.com/stoatchat/for-web/issues/1931)) ([8f400ba](https://github.com/stoatchat/for-web/commit/8f400ba501310da07490645d85a2e4bc6fede89a))

## [0.19.1](https://github.com/stoatchat/for-web/compare/stoat-for-web-v0.19.0...stoat-for-web-v0.19.1) (2026-12-17)


### Bug Fixes

* handle discover request errors and rate limits ([#1896](https://github.com/stoatchat/for-web/issues/1896)) ([ea8fef8](https://github.com/stoatchat/for-web/commit/ea8fef876010cfea12a58313ac5f600d2ec5d8a7))
* stop screen shares flashing when someone talks ([#1909](https://github.com/stoatchat/for-web/issues/1909)) ([3f15c8f](https://github.com/stoatchat/for-web/commit/3f15c8fb0fe59da07a8b6ec1dc48641f8ff7fa85))

## [0.19.0](https://github.com/stoatchat/for-web/compare/stoat-for-web-v0.18.3...stoat-for-web-v0.19.0) (2026-12-15)


### Features

* add expiration and max use options to Create Invite modal ([#1678](https://github.com/stoatchat/for-web/issues/1678)) ([bab5611](https://github.com/stoatchat/for-web/commit/bab5611eea75f7ef499c172bf4ca84899e71930b))
* Add notices to the available design components ([#1898](https://github.com/stoatchat/for-web/issues/1898)) ([7af0e6a](https://github.com/stoatchat/for-web/commit/7af0e6a894dce24045d61689218eb116dcd0bad9))
* embeded gifs on hover ([aeeed86](https://github.com/stoatchat/for-web/commit/aeeed8663a2daaaa74214aea5e17270b8d75484f))
* gif embed play only on hover ([#1014](https://github.com/stoatchat/for-web/issues/1014)) ([aeeed86](https://github.com/stoatchat/for-web/commit/aeeed8663a2daaaa74214aea5e17270b8d75484f))
* initial work on accessibility settings ([#579](https://github.com/stoatchat/for-web/issues/579)) ([3367007](https://github.com/stoatchat/for-web/commit/336700718a752c3f325563266db18adfd92d2753))
* push to talk, push to mute and customisable keybinds ([#1857](https://github.com/stoatchat/for-web/issues/1857)) ([d5c3625](https://github.com/stoatchat/for-web/commit/d5c3625484a78e9ae6749201ca28d08276a33c2c))
* Put the current server first in the emoji server list ([#1841](https://github.com/stoatchat/for-web/issues/1841)) ([07aa37b](https://github.com/stoatchat/for-web/commit/07aa37bd03c8e53a0343cd2e6ef07da7000ae7b8))
* Slider2 component ([#1826](https://github.com/stoatchat/for-web/issues/1826)) ([28a7632](https://github.com/stoatchat/for-web/commit/28a7632faafe986fc11a98bf43b6834b0c6d28da))
* TabGroup component ([#1828](https://github.com/stoatchat/for-web/issues/1828)) ([7e0ab52](https://github.com/stoatchat/for-web/commit/7e0ab52930c12de43fc67ed7e59caaae7811f301))
* view server as role ([#1733](https://github.com/stoatchat/for-web/issues/1733)) ([7f852e7](https://github.com/stoatchat/for-web/commit/7f852e70e83587e521b99de1f5d7b63b7cc5af1e))


### Bug Fixes

* Gif picker won't jump anymore and fetch emojis on picker open ([#1899](https://github.com/stoatchat/for-web/issues/1899)) ([2943bdc](https://github.com/stoatchat/for-web/commit/2943bdcc5484c9c1acc6ea115e6f7f97f43bb779))
* **i18n:** localise member list category names and member count ([#1906](https://github.com/stoatchat/for-web/issues/1906)) ([08e1128](https://github.com/stoatchat/for-web/commit/08e1128b452df16e92ab1684d718c56326650a03))
* **member-list:** only show timeout icon to moderators ([1b44deb](https://github.com/stoatchat/for-web/commit/1b44deb986f87ccdfa9df774c5720cfd7821eed8))
* only show timeout icon to moderators ([#1905](https://github.com/stoatchat/for-web/issues/1905)) ([1b44deb](https://github.com/stoatchat/for-web/commit/1b44deb986f87ccdfa9df774c5720cfd7821eed8))
* role hierarchy enforcement ([#1897](https://github.com/stoatchat/for-web/issues/1897)) ([f8a398f](https://github.com/stoatchat/for-web/commit/f8a398f306bbd900f722f41c06360294fd3efc5f))
* stop gif picker tiles from swapping places when loading more ([#1893](https://github.com/stoatchat/for-web/issues/1893)) ([fb55a74](https://github.com/stoatchat/for-web/commit/fb55a74e83573d18a77f70e4bcb1be58a732f87f))
* Store favourite dates as strings instead of Dates to prevent wipe ([#1868](https://github.com/stoatchat/for-web/issues/1868)) ([1e9f18c](https://github.com/stoatchat/for-web/commit/1e9f18ceb4d408fe1ec5a7a2b9421a648ceeef74))
* Unfavouriting a custom emoji no longer breaks the picker ([#1869](https://github.com/stoatchat/for-web/issues/1869)) ([a561c62](https://github.com/stoatchat/for-web/commit/a561c62336e2aedf8d415cb21dc51042fe35639c))
* unload off-screen gifs in the gif picker ([#1892](https://github.com/stoatchat/for-web/issues/1892)) ([647115b](https://github.com/stoatchat/for-web/commit/647115b78ba064e912f14e4a4d918bcafe14e987))

## [0.18.3](https://github.com/stoatchat/for-web/compare/stoat-for-web-v0.18.2...stoat-for-web-v0.18.3) (2026-12-04)


### Bug Fixes

* **ios:** stop push notification setup re-running on every launch ([#1824](https://github.com/stoatchat/for-web/issues/1824)) ([4a2b50c](https://github.com/stoatchat/for-web/commit/4a2b50cd81a3e650cd58908feaae191835aa11d0))
* **ios:** stop the composer drifting and match the home indicator area ([#1822](https://github.com/stoatchat/for-web/issues/1822)) ([f79d8f6](https://github.com/stoatchat/for-web/commit/f79d8f6b438d08141099ccec42a94564a01e565a))
* scroll to your own messages again after sending ([#1852](https://github.com/stoatchat/for-web/issues/1852)) ([46591cd](https://github.com/stoatchat/for-web/commit/46591cd4431c047e3eb154981dcac6c98ed61ae5))
* show who reacted on long press on mobile ([#1850](https://github.com/stoatchat/for-web/issues/1850)) ([502c0cc](https://github.com/stoatchat/for-web/commit/502c0ccc3951d9dc9846d6489e206267ab6afea7))
* titlebar update indicator not working ([#1837](https://github.com/stoatchat/for-web/issues/1837)) ([fa42b75](https://github.com/stoatchat/for-web/commit/fa42b75c8a2cab0b6e28718a42b4446dcd221093))

## [0.18.2](https://github.com/stoatchat/for-web/compare/stoat-for-web-v0.18.1...stoat-for-web-v0.18.2) (2026-11-29)


### Bug Fixes

* Yoink was a dev string ([#1843](https://github.com/stoatchat/for-web/issues/1843)) ([dc5650e](https://github.com/stoatchat/for-web/commit/dc5650e562ea4c5f5b01688e0675d5afcd904c86))

## [0.18.1](https://github.com/stoatchat/for-web/compare/stoat-for-web-v0.18.0...stoat-for-web-v0.18.1) (2026-11-29)


### Bug Fixes

* dialog content not using full width ([#1839](https://github.com/stoatchat/for-web/issues/1839)) ([47541af](https://github.com/stoatchat/for-web/commit/47541af47a55f2c054267fe80061c33d76920d64))

## [0.18.0](https://github.com/stoatchat/for-web/compare/stoat-for-web-v0.17.0...stoat-for-web-v0.18.0) (2026-11-28)


### Features

* allow marking an entire server folder as read ([#1802](https://github.com/stoatchat/for-web/issues/1802)) ([4c1493e](https://github.com/stoatchat/for-web/commit/4c1493ea594e4c659da0bd87a38629e544bdf348))
* avatar radius setting ([#1585](https://github.com/stoatchat/for-web/issues/1585)) ([4e540e0](https://github.com/stoatchat/for-web/commit/4e540e0928cb1bcb1da78839ca1f2e461abbab7b))
* clearer error messages in add friend UI ([#1827](https://github.com/stoatchat/for-web/issues/1827)) ([064b818](https://github.com/stoatchat/for-web/commit/064b81852560183537aa7b5498b564cd5d1b4917))
* Favourite gifs and emojis, recent emojis ([#1714](https://github.com/stoatchat/for-web/issues/1714)) ([5b67751](https://github.com/stoatchat/for-web/commit/5b6775148c2c8d441090ef28601fd686b75fe3e1))
* optionally join voice channels with a double click ([#1792](https://github.com/stoatchat/for-web/issues/1792)) ([25f757e](https://github.com/stoatchat/for-web/commit/25f757eae7a1df63c940ece7916a8ea77d6034b8))
* quick switcher (ctrl + k) ([#1684](https://github.com/stoatchat/for-web/issues/1684)) ([9e1a259](https://github.com/stoatchat/for-web/commit/9e1a2598e656699a6aa18f6c602633c513cf0b70))
* **ui:** full-screen dialogs ([#1765](https://github.com/stoatchat/for-web/issues/1765)) ([5401edb](https://github.com/stoatchat/for-web/commit/5401edb52d11a80ef2b8a41649e1b3ff5309dc8e))
* use gifbox api directly ([#1811](https://github.com/stoatchat/for-web/issues/1811)) ([a97fa9c](https://github.com/stoatchat/for-web/commit/a97fa9c626ab8320cd9783e4d563def2b1a642f2))
* Use new full screen modal for changelog on phone breakpoint ([#1835](https://github.com/stoatchat/for-web/issues/1835)) ([e4af906](https://github.com/stoatchat/for-web/commit/e4af9069ec8ef7cb58ac895a4e6554fe2d53dadb))


### Bug Fixes

* accidental macOS key retention ([#1812](https://github.com/stoatchat/for-web/issues/1812)) ([81d6248](https://github.com/stoatchat/for-web/commit/81d62489e2890a43d605a3181418983254203032))
* Desktop config getter hardened ([#1816](https://github.com/stoatchat/for-web/issues/1816)) ([71b6cb1](https://github.com/stoatchat/for-web/commit/71b6cb16ebf3b31823be7b3f47f575b98a1eeacc))
* high contrast themes being unreadable in some places ([#1577](https://github.com/stoatchat/for-web/issues/1577)) ([13d27e1](https://github.com/stoatchat/for-web/commit/13d27e1ac4b3e0c5064bef0c9532cfdd401b7e10))
* in-editor mention chip not using correct colour ([#1818](https://github.com/stoatchat/for-web/issues/1818)) ([20623fb](https://github.com/stoatchat/for-web/commit/20623fb854c65691e321d5b47bc5a422ab269938))
* **ios:** recover the drawer after backgrounding and start the slide on tap ([#1789](https://github.com/stoatchat/for-web/issues/1789)) ([d606f88](https://github.com/stoatchat/for-web/commit/d606f88c17f7a69e87c4c34e38f1d0a2114d62fd))
* Make unread divider more reliable ([#1823](https://github.com/stoatchat/for-web/issues/1823)) ([a9c422e](https://github.com/stoatchat/for-web/commit/a9c422e3ee2b4779398354a27ee8d4e6779ed47a))
* memory leak on logout and account switch ([#1808](https://github.com/stoatchat/for-web/issues/1808)) ([20e4540](https://github.com/stoatchat/for-web/commit/20e45401d1ddcd0d5e0060996f2688725b88c0bf))
* Modal scrim inert when not showing ([#1815](https://github.com/stoatchat/for-web/issues/1815)) ([e5a98c3](https://github.com/stoatchat/for-web/commit/e5a98c33051a66d42ff1adbfa093580c1c45d086))
* Remove gpu rasterization layer on settings modal causing text blur ([#1821](https://github.com/stoatchat/for-web/issues/1821)) ([ab26e56](https://github.com/stoatchat/for-web/commit/ab26e563b6c80ff62b9ef2def7742df2315dea72))
* Rewrite copyAssets to work with missing assets ([#1817](https://github.com/stoatchat/for-web/issues/1817)) ([60748fd](https://github.com/stoatchat/for-web/commit/60748fde2142ffda0abc0c0131ab73887caa8ed7))
* use circular avatar shape on mention chips ([#1829](https://github.com/stoatchat/for-web/issues/1829)) ([ba27ab8](https://github.com/stoatchat/for-web/commit/ba27ab8a82f2f57902a2707ed886e5d589e6b3c8))

## [0.17.0](https://github.com/stoatchat/for-web/compare/stoat-for-web-v0.16.3...stoat-for-web-v0.17.0) (2026-11-13)

### Features

- action sheet menu support for mobile devices ([#1751](https://github.com/stoatchat/for-web/issues/1751)) ([a98f976](https://github.com/stoatchat/for-web/commit/a98f976c645203040fa1b022a46e4216d9fe035c))
- add google sans flex variable to font list ([#1608](https://github.com/stoatchat/for-web/issues/1608)) ([f7b2d6c](https://github.com/stoatchat/for-web/commit/f7b2d6cf0c899477373fb3b6178a18fdea541b24))
- add use external emojis permission ([#1675](https://github.com/stoatchat/for-web/issues/1675)) ([afee74f](https://github.com/stoatchat/for-web/commit/afee74f4e1857f056e107fdf2b34012a33f11e5a))
- Multi-user account switching ([#1217](https://github.com/stoatchat/for-web/issues/1217)) ([da8dd84](https://github.com/stoatchat/for-web/commit/da8dd844cd678fb02fe3c927fdf01bb85af071be))
- show headset mic for voice channel mentions ([#1251](https://github.com/stoatchat/for-web/issues/1251)) ([435029d](https://github.com/stoatchat/for-web/commit/435029d5787268b476bf19437c5648480c016cc8))
- transfer group owner ([#1263](https://github.com/stoatchat/for-web/issues/1263)) ([60ec343](https://github.com/stoatchat/for-web/commit/60ec343007bafb85024a8426eebbf7c30dabd131))

### Bug Fixes

- Check if navigator.mediaDevices is null and if window is defined ([#1774](https://github.com/stoatchat/for-web/issues/1774)) ([56bc94c](https://github.com/stoatchat/for-web/commit/56bc94cdc8137fc58e229163c223e90f04fa2cc8))
- Don't start autocomplete until there's more than 1 character ([#1772](https://github.com/stoatchat/for-web/issues/1772)) ([ec3a1f6](https://github.com/stoatchat/for-web/commit/ec3a1f668d99366c935cb7d3bb82f4ed7c556f7c))
- drop stale fetch results after channel switch ([#1781](https://github.com/stoatchat/for-web/issues/1781)) ([f6172ed](https://github.com/stoatchat/for-web/commit/f6172edcc24beb2ead2107be7c7fcc1a15efb3f4))
- gifbox embeds and point image viewer to original url ([#1739](https://github.com/stoatchat/for-web/issues/1739)) ([70c0dd6](https://github.com/stoatchat/for-web/commit/70c0dd614f23e1007d6b4741baa771ea1fc086bc))
- if we don't have ReadMessageHistory don't spam the fetch requests ([#1768](https://github.com/stoatchat/for-web/issues/1768)) ([5ff61b6](https://github.com/stoatchat/for-web/commit/5ff61b62f5cdba7c9ac88789c17b28ce30e933f7))
- **ios:** don't throw on new messages when Notification is unavailable ([#1746](https://github.com/stoatchat/for-web/issues/1746)) ([35898b5](https://github.com/stoatchat/for-web/commit/35898b52664a9de2cf61406e9b6f9dcd8656f05c))
- **ios:** keep the message bar and overlays clear of the home indicator ([#1747](https://github.com/stoatchat/for-web/issues/1747)) ([c563b45](https://github.com/stoatchat/for-web/commit/c563b45fe67d57c8c9e2525cbec0450e12cd7252))
- **ios:** let Safari pan the page for the keyboard ([#1788](https://github.com/stoatchat/for-web/issues/1788)) ([d98e45e](https://github.com/stoatchat/for-web/commit/d98e45e458debbc1c88841739a0e87d0a246d3b9))
- **ios:** reset the sidebar drawer when a swipe is cancelled ([#1748](https://github.com/stoatchat/for-web/issues/1748)) ([b59e4ae](https://github.com/stoatchat/for-web/commit/b59e4aefcaf6ba13537f6accfe9d80e01cfc096f))
- IsWayland is a promise ([#1773](https://github.com/stoatchat/for-web/issues/1773)) ([6a623b5](https://github.com/stoatchat/for-web/commit/6a623b565463f48116dc95485e6d3a2594b01c32))
- missing title attribute for links ([#1776](https://github.com/stoatchat/for-web/issues/1776)) ([21b367e](https://github.com/stoatchat/for-web/commit/21b367e220f545836f8e5311d60de92c7084e52a))
- Move AUP to Community Guidelines and make it more clickable ([#1266](https://github.com/stoatchat/for-web/issues/1266)) ([9a4d17f](https://github.com/stoatchat/for-web/commit/9a4d17f0fa82ac53914c8de80570f7cf894abe3a))
- **multi-user:** Weird edge-case localforage race condition ([#1730](https://github.com/stoatchat/for-web/issues/1730)) ([095fe21](https://github.com/stoatchat/for-web/commit/095fe21a483221b951b3aaf63e7e01b3797451e4))
- Parse the error correctly for discover ([#1749](https://github.com/stoatchat/for-web/issues/1749)) ([dd3cbd2](https://github.com/stoatchat/for-web/commit/dd3cbd29f7fd4012117f0e73bd4a66a054c6ee2b))
- Tooltips don't pop in the usercard anymore ([#1737](https://github.com/stoatchat/for-web/issues/1737)) ([36bbfdc](https://github.com/stoatchat/for-web/commit/36bbfdc9ebce9f09bb747d4d50ac762b596bae6c))
- untranslated strings ([#1738](https://github.com/stoatchat/for-web/issues/1738)) ([e445668](https://github.com/stoatchat/for-web/commit/e445668364e5d44c78083050524b1bda747a2714))
- users without ManageChannel can't leave groups ([#1767](https://github.com/stoatchat/for-web/issues/1767)) ([cca90b0](https://github.com/stoatchat/for-web/commit/cca90b0a02befd7c5aed5495ed8b06b14630ad9e))
- **voice:** fix fullscreen call card overlays and screen share ([#1770](https://github.com/stoatchat/for-web/issues/1770)) ([1c5fce6](https://github.com/stoatchat/for-web/commit/1c5fce6db9c6edd30798797c78b180cf6878857f))

## [0.16.3](https://github.com/stoatchat/for-web/compare/stoat-for-web-v0.16.2...stoat-for-web-v0.16.3) (2026-10-13)

### Reverts

- Message toolbar not appearing on hybrid devices after PR 1715 ([#1726](https://github.com/stoatchat/for-web/issues/1726)) ([aa10325](https://github.com/stoatchat/for-web/commit/aa1032597b62e71571f1828877d65504c4be5506))
- Message toolbar not appearing on hybrid devices after PR 1719 ([aa10325](https://github.com/stoatchat/for-web/commit/aa1032597b62e71571f1828877d65504c4be5506))

## [0.16.2](https://github.com/stoatchat/for-web/compare/stoat-for-web-v0.16.1...stoat-for-web-v0.16.2) (2026-10-12)

### Bug Fixes

- add polyfills to prevent startup crash on Safari &lt; 18.4 ([#1700](https://github.com/stoatchat/for-web/issues/1700)) ([b5e4b3e](https://github.com/stoatchat/for-web/commit/b5e4b3e89c9948cd4f93de58586595707af8f11c))
- Attachment width & colors ([#1717](https://github.com/stoatchat/for-web/issues/1717)) ([18a474d](https://github.com/stoatchat/for-web/commit/18a474de87fb3a7a4efa3003d258c7aa5ed7a0b4))
- break out of nested client when Discover iframe navigates to the app ([#1711](https://github.com/stoatchat/for-web/issues/1711)) ([fba5de3](https://github.com/stoatchat/for-web/commit/fba5de33c3572f3ed5c9d31b00842473c590dc1e))
- Changing from home to a text channel no longer re-fetches upwards ([#1723](https://github.com/stoatchat/for-web/issues/1723)) ([9aad54e](https://github.com/stoatchat/for-web/commit/9aad54ef64359fc5dc05dc4d7f95a903e1334a59))
- Channel will no longer be stuck when moving back and forth ([#1699](https://github.com/stoatchat/for-web/issues/1699)) ([91397cd](https://github.com/stoatchat/for-web/commit/91397cd6db14ff04b6971643104aef38a50278eb))
- **ios:** keep the message box above the keyboard ([#1719](https://github.com/stoatchat/for-web/issues/1719)) ([4e50383](https://github.com/stoatchat/for-web/commit/4e50383e3f65f93fff758c0dcbbf696338f468a6))
- **ios:** long press, sticky hover and stuck tooltips ([#1715](https://github.com/stoatchat/for-web/issues/1715)) ([f80785f](https://github.com/stoatchat/for-web/commit/f80785fe960369cfc666232118a588a4a3d23d37))
- **ios:** stop message list jumping and pull-to-refresh while scrolling ([#1716](https://github.com/stoatchat/for-web/issues/1716)) ([1af30e5](https://github.com/stoatchat/for-web/commit/1af30e5f80b224768426d593ef027382b5730cb0))
- scrollToNearestMessage handles message not found ([#1718](https://github.com/stoatchat/for-web/issues/1718)) ([8cd4875](https://github.com/stoatchat/for-web/commit/8cd48758a419e1f679c9f12cdb219821c5ca6553))
- **ui:** avoid evaluating floating accessor in cleanup ([#1720](https://github.com/stoatchat/for-web/issues/1720)) ([531a3b2](https://github.com/stoatchat/for-web/commit/531a3b220aa2e74bce69e674b2c6eed0574af04d))
- **ui:** suppress ping badges in muted channels ([#1688](https://github.com/stoatchat/for-web/issues/1688)) ([398c8a5](https://github.com/stoatchat/for-web/commit/398c8a51d57100af522bcbc583190c26009c1e9c))
- Update stoatjs for better websocket handling, less reconnects ([#1707](https://github.com/stoatchat/for-web/issues/1707)) ([019e27d](https://github.com/stoatchat/for-web/commit/019e27daf4f9987fcca2a28bdd9fb20829b787e2))

## [0.16.1](https://github.com/stoatchat/for-web/compare/stoat-for-web-v0.16.0...stoat-for-web-v0.16.1) (2026-10-01)

### Bug Fixes

- Ack on refocus ([#1681](https://github.com/stoatchat/for-web/issues/1681)) ([74f8a6d](https://github.com/stoatchat/for-web/commit/74f8a6d91a985785a9c8ca4c6072569010dbdb06))
- add "quiet zone" for TOTP QR code ([#1671](https://github.com/stoatchat/for-web/issues/1671)) ([48b1fcd](https://github.com/stoatchat/for-web/commit/48b1fcd7f299abeba86977ce6cb49c42bf191a9b))
- Autocomplete now adds ZWNJ on regional indicators ([#1686](https://github.com/stoatchat/for-web/issues/1686)) ([c3c43a4](https://github.com/stoatchat/for-web/commit/c3c43a4828d05b294242b84148c10b7eb1a2fb27))
- Delete modal no longer crashes when deleting system messages ([#1674](https://github.com/stoatchat/for-web/issues/1674)) ([eec37d5](https://github.com/stoatchat/for-web/commit/eec37d5b7f7237ffd14bf5b233f191758c47c8e8))
- Dialog buttons round again ([#1680](https://github.com/stoatchat/for-web/issues/1680)) ([494b73e](https://github.com/stoatchat/for-web/commit/494b73ea0e33db8fb77dd6966a1a0c6fd1b32e77))
- Disable gifbox if no embed perms ([#1682](https://github.com/stoatchat/for-web/issues/1682)) ([05f9300](https://github.com/stoatchat/for-web/commit/05f93002605afe0cef0e7e6e45bff2598996bfbd))
- image/video lightbox has context menu now ([#1619](https://github.com/stoatchat/for-web/issues/1619)) ([380f059](https://github.com/stoatchat/for-web/commit/380f059f065e5affac851d0a9998f0f50885d471))
- Standalone Regional indicators stay separate now due to ZWNJ ([#1666](https://github.com/stoatchat/for-web/issues/1666)) ([1bcd45c](https://github.com/stoatchat/for-web/commit/1bcd45c5e4366c69f0871ba71c10b476e8bec684))
- **voice:** prevent call drops on screen share ([#1679](https://github.com/stoatchat/for-web/issues/1679)) ([b8aa4fb](https://github.com/stoatchat/for-web/commit/b8aa4fbfb6978a5dce20cde9e1c756d087120fc5))
- **voice:** prevent calls dropping on screen share by updating livekit-client to 2.22.3 ([b8aa4fb](https://github.com/stoatchat/for-web/commit/b8aa4fbfb6978a5dce20cde9e1c756d087120fc5))

## [0.16.0](https://github.com/stoatchat/for-web/compare/stoat-for-web-v0.15.3...stoat-for-web-v0.16.0) (2026-09-25)

### Features

- Add discover buttons and flow for bots and servers ([#1572](https://github.com/stoatchat/for-web/issues/1572)) ([fbba89e](https://github.com/stoatchat/for-web/commit/fbba89e68977ff60ed911fef401723914d9bbf3c))
- add functionality to mark attachments as spoilers ([#1597](https://github.com/stoatchat/for-web/issues/1597)) ([de5379b](https://github.com/stoatchat/for-web/commit/de5379b12c37af0a5b777998693565c5cfe3f86d))
- add public bot toggle to bot editor ([#1482](https://github.com/stoatchat/for-web/issues/1482)) ([2c5bcb4](https://github.com/stoatchat/for-web/commit/2c5bcb4108eaaf9745a91ab8f3f16cc6a4b0037f))
- Add regional indicators and more emoji shorthands ([#1203](https://github.com/stoatchat/for-web/issues/1203)) ([a914137](https://github.com/stoatchat/for-web/commit/a914137f8d0ea731b18cfc62b69cc58682e37325))
- Add the ability to rename emojis and rebuild emoji ui ([#1648](https://github.com/stoatchat/for-web/issues/1648)) ([b8f9e57](https://github.com/stoatchat/for-web/commit/b8f9e57100d3676cef7994ecbf494a316c2b6361))
- add timeout to member context menu ([#1384](https://github.com/stoatchat/for-web/issues/1384)) ([ca0dc59](https://github.com/stoatchat/for-web/commit/ca0dc59917fcfbcd1e152e5737d9c7227eee5172))
- Call layout v2.0 ([#1555](https://github.com/stoatchat/for-web/issues/1555)) ([e507617](https://github.com/stoatchat/for-web/commit/e50761785bf50a9b7cb829c40d33c06acee09256))
- Enhance Playwright version validation in default.nix ([#1616](https://github.com/stoatchat/for-web/issues/1616)) ([643b8f0](https://github.com/stoatchat/for-web/commit/643b8f02b275ed34e92214627a73f18c317185ca))
- image cropping ([#1600](https://github.com/stoatchat/for-web/issues/1600)) ([b4c03e1](https://github.com/stoatchat/for-web/commit/b4c03e14fc9b338ba28413c671213f1101688e8f))
- new login experience ([#1655](https://github.com/stoatchat/for-web/issues/1655)) ([56e7191](https://github.com/stoatchat/for-web/commit/56e7191cdfbffca2c4c28920e9c6459e0213a973))
- redesign channel drag and drop ([#1642](https://github.com/stoatchat/for-web/issues/1642)) ([4979021](https://github.com/stoatchat/for-web/commit/49790210c5afe8233b973b48640eac9484710b8c))
- server folders in the server list ([#1589](https://github.com/stoatchat/for-web/issues/1589)) ([b0354d9](https://github.com/stoatchat/for-web/commit/b0354d9590a8af9f47f03340584a163299739501))
- show embed icon for user/bot embeds (if present) ([#1494](https://github.com/stoatchat/for-web/issues/1494)) ([1f49fd8](https://github.com/stoatchat/for-web/commit/1f49fd8dadb68ac2ae35ae7321466157a9babd06))
- show embed icon for user/bot embeds (if present) ([#1494](https://github.com/stoatchat/for-web/issues/1494)) ([3450d2a](https://github.com/stoatchat/for-web/commit/3450d2a2eb1acc6fb775e290c73e18595d77eb54))
- show embed icon for user/bot embeds (if present) ([#1494](https://github.com/stoatchat/for-web/issues/1494)) ([919baec](https://github.com/stoatchat/for-web/commit/919baec99d627544747c99916f426110aae7493e))
- unread channel call to action ([#1643](https://github.com/stoatchat/for-web/issues/1643)) ([0b79a34](https://github.com/stoatchat/for-web/commit/0b79a34d67b67bb124dd6c1a0f59d6123b02b7bf))

### Bug Fixes

- Allow re-viewing existing invite codes ([#1488](https://github.com/stoatchat/for-web/issues/1488)) ([1677503](https://github.com/stoatchat/for-web/commit/1677503619e62ac298c5b1b3b20855d1f32c216a))
- auto-scroll when reaching edge in channel list ([#1630](https://github.com/stoatchat/for-web/issues/1630)) ([38c3465](https://github.com/stoatchat/for-web/commit/38c34655589684743cdcce4a505b16c96212f2a7))
- border radius on connected button groups ([#663](https://github.com/stoatchat/for-web/issues/663)) ([edd72eb](https://github.com/stoatchat/for-web/commit/edd72eba37ab6a493bb94763aec564c2d924ff67))
- correctly handle hidden channels being re-ordered ([#1639](https://github.com/stoatchat/for-web/issues/1639)) ([10e5934](https://github.com/stoatchat/for-web/commit/10e593484504351f1ba902a70f30baed7bd01633))
- Don't allow message prefix to overflow to prevent bounce on sending ([#1598](https://github.com/stoatchat/for-web/issues/1598)) ([04afce2](https://github.com/stoatchat/for-web/commit/04afce2b5ec4a8da0d91255fdbaabf753057e311))
- don't fetch all users for reactions ([#1612](https://github.com/stoatchat/for-web/issues/1612)) ([eab09bc](https://github.com/stoatchat/for-web/commit/eab09bcabb9985a7c416608cf16129c8fd3ac181))
- Fresh installs should no longer overwrite syncs ([#1622](https://github.com/stoatchat/for-web/issues/1622)) ([33a9465](https://github.com/stoatchat/for-web/commit/33a9465d850536815f712fce0d23fb8312f0ddd4))
- guard against bot.user being undefined in delete confirmation dialog ([#1567](https://github.com/stoatchat/for-web/issues/1567)) ([2071036](https://github.com/stoatchat/for-web/commit/2071036d4c5765b9afaf4ac588dab3156d92343b)), closes [#1508](https://github.com/stoatchat/for-web/issues/1508)
- Icon buttons have radii again ([#1659](https://github.com/stoatchat/for-web/issues/1659)) ([194e77b](https://github.com/stoatchat/for-web/commit/194e77b2529597c10eed4243e07291ab97bcaefb))
- ignore text in attachment file DnD zone & don't flicker ([#1614](https://github.com/stoatchat/for-web/issues/1614)) ([772f584](https://github.com/stoatchat/for-web/commit/772f584cd8dcbb5d0cd620891c677d33188327cd))
- image cropper ([#1658](https://github.com/stoatchat/for-web/issues/1658)) ([f02e0e1](https://github.com/stoatchat/for-web/commit/f02e0e1ae36ad632d597f18fb90e625317887b25))
- **instance:** Don't show remote channel on selfhosted for own origin ([#1649](https://github.com/stoatchat/for-web/issues/1649)) ([6411c8e](https://github.com/stoatchat/for-web/commit/6411c8ee179958bfa887cb07cb6baae85fbfc677))
- **instance:** Webhook link should use API URL instead of frontend URL ([#1654](https://github.com/stoatchat/for-web/issues/1654)) ([162b339](https://github.com/stoatchat/for-web/commit/162b339e5c83c4fc75e4c06e135fa6e3cf0d7862))
- keep server drag ghost pinned on scroll ([#1657](https://github.com/stoatchat/for-web/issues/1657)) ([5831df7](https://github.com/stoatchat/for-web/commit/5831df75ed244b3fc81b057d1499768047f7a5cb))
- keep the channel list from jumping to the top ([#1583](https://github.com/stoatchat/for-web/issues/1583)) ([4b18d9e](https://github.com/stoatchat/for-web/commit/4b18d9e77790cef725111aa8cd5aaad63aba1b52))
- let channels be reordered right after expanding a category ([#1641](https://github.com/stoatchat/for-web/issues/1641)) ([aa5dab1](https://github.com/stoatchat/for-web/commit/aa5dab163677c85234c495fb4d535c159b246cf9))
- Make scrolling between channels more consistent ([#1599](https://github.com/stoatchat/for-web/issues/1599)) ([8ea8992](https://github.com/stoatchat/for-web/commit/8ea89922104e49dbf27a5258c785444eb18cfa8b))
- Mobile-friendly changes for emoji picker ([#1301](https://github.com/stoatchat/for-web/issues/1301)) ([9d2d64c](https://github.com/stoatchat/for-web/commit/9d2d64c3295e4df82a5f992b853f6b2089dfaa43))
- pick the drop slot from the cursor ([#1640](https://github.com/stoatchat/for-web/issues/1640)) ([d53a94b](https://github.com/stoatchat/for-web/commit/d53a94b47e5d268587dce7e609e14f7cf3b12dd9))
- remove delete button from DMs list ([#1644](https://github.com/stoatchat/for-web/issues/1644)) ([9f8e6c4](https://github.com/stoatchat/for-web/commit/9f8e6c4fc491626399ba754f9c81084bf992f142))
- Remove touch listeners on tooltip ([#1651](https://github.com/stoatchat/for-web/issues/1651)) ([0d3ef9a](https://github.com/stoatchat/for-web/commit/0d3ef9aee1c795a01829d80b5542a4e931c938d5))
- **ui:** Update tooltip content based on friend requests ([#1631](https://github.com/stoatchat/for-web/issues/1631)) ([35aebf4](https://github.com/stoatchat/for-web/commit/35aebf4366baa024cb572d51bb0d03bfaf64bec1))
- use approximate_member_count instead of a hardcoded server list ([#1650](https://github.com/stoatchat/for-web/issues/1650)) ([81bfccd](https://github.com/stoatchat/for-web/commit/81bfccd8e38365e48994034ea593f5f66c78c923))
- use live updates in GIF search ([#1628](https://github.com/stoatchat/for-web/issues/1628)) ([eeddbf7](https://github.com/stoatchat/for-web/commit/eeddbf75df2d32a8da21303b8c86b4c985176917))
- Visual padding issues ([#1558](https://github.com/stoatchat/for-web/issues/1558)) ([b8cf336](https://github.com/stoatchat/for-web/commit/b8cf336b3ef754477328533798770ae337e2e69f))
- Voice outline works in pip again ([#1603](https://github.com/stoatchat/for-web/issues/1603)) ([36296b1](https://github.com/stoatchat/for-web/commit/36296b17e16979025559f39a17924eac3224a1b3))
- Webhook link should use API URL instead of frontend URL ([162b339](https://github.com/stoatchat/for-web/commit/162b339e5c83c4fc75e4c06e135fa6e3cf0d7862))
- website embed title overflowing card, double icon on embed ([#1575](https://github.com/stoatchat/for-web/issues/1575)) ([6664cb2](https://github.com/stoatchat/for-web/commit/6664cb2e81b19cb89942e97e88ec03139253d7a6))

## [0.15.3](https://github.com/stoatchat/for-web/compare/stoat-for-web-v0.15.2...stoat-for-web-v0.15.3) (2026-08-28)

### Bug Fixes

- actually fetch the user in the background without blocking rendering ([6ee204c](https://github.com/stoatchat/for-web/commit/6ee204c1aab970704c895d5ce14ac9067a484cf3))
- actually fetch the user in the background without blocking ui ([#1554](https://github.com/stoatchat/for-web/issues/1554)) ([6ee204c](https://github.com/stoatchat/for-web/commit/6ee204c1aab970704c895d5ce14ac9067a484cf3))
- Combine slowmode and typing indicators into one ui ([#1541](https://github.com/stoatchat/for-web/issues/1541)) ([c2eb345](https://github.com/stoatchat/for-web/commit/c2eb34560dfce89ce71ce7dc55d003108e688182))
- Ensures virtualMic finds pipewire sink with or without prefix ([#1545](https://github.com/stoatchat/for-web/issues/1545)) ([342920b](https://github.com/stoatchat/for-web/commit/342920b952bd080d3e4719eb64f9439d86bab0df))
- External link and invite paths on self-hosted ([#1521](https://github.com/stoatchat/for-web/issues/1521)) ([039ba1c](https://github.com/stoatchat/for-web/commit/039ba1cb8fa62bab966f8a636ef817b4cef87723))
- Make slowmode tooltip work ([#1547](https://github.com/stoatchat/for-web/issues/1547)) ([61d0972](https://github.com/stoatchat/for-web/commit/61d097230a93de8fccc0cdfcaa424d4601f96a08))
- missing file size in banner ([#1544](https://github.com/stoatchat/for-web/issues/1544)) ([db55975](https://github.com/stoatchat/for-web/commit/db55975a8964ae119aa8f8b6e6a8b9ea19f675b2))
- Normalize regex format ([#1538](https://github.com/stoatchat/for-web/issues/1538)) ([cc84f9e](https://github.com/stoatchat/for-web/commit/cc84f9e4187eb308a2aac938a640944e791b6e8a))
- Reset screenshare encoding after changing resolution ([#1532](https://github.com/stoatchat/for-web/issues/1532)) ([10df7bf](https://github.com/stoatchat/for-web/commit/10df7bf72d33596d7d1a628b6120aa38bdaaae90))
- Show file size validation errors ([#1518](https://github.com/stoatchat/for-web/issues/1518)) ([1eafe60](https://github.com/stoatchat/for-web/commit/1eafe601b08beb72ba0425e8bbb98a1686e9f334))
- unknown users when full member list is not loaded ([#1529](https://github.com/stoatchat/for-web/issues/1529)) ([609274d](https://github.com/stoatchat/for-web/commit/609274d4b37fba572eab7338391a5b7a09759ce9))

## [0.15.2](https://github.com/stoatchat/for-web/compare/stoat-for-web-v0.15.1...stoat-for-web-v0.15.2) (2026-08-18)

### Bug Fixes

- Default to enhanced noise suppression (rnnoise) ([#1512](https://github.com/stoatchat/for-web/issues/1512)) ([4a1c872](https://github.com/stoatchat/for-web/commit/4a1c87270a8de1e77f474fc28d278e40b4ed3ba2))
- Limit camera to 720p ([#1513](https://github.com/stoatchat/for-web/issues/1513)) ([0c29ea9](https://github.com/stoatchat/for-web/commit/0c29ea9c7e511fb83cec7274ad853e29db3bab71))
- limit users in voice call preview to 3, like on android ([#1509](https://github.com/stoatchat/for-web/issues/1509)) ([fc7a020](https://github.com/stoatchat/for-web/commit/fc7a020139c3c7c69f7ae785b4a2b816cd5211af))

## [0.15.1](https://github.com/stoatchat/for-web/compare/stoat-for-web-v0.15.0...stoat-for-web-v0.15.1) (2026-08-17)

### Bug Fixes

- allow selecting channel description in ChannelInfoModal ([#1496](https://github.com/stoatchat/for-web/issues/1496)) ([9b09d43](https://github.com/stoatchat/for-web/commit/9b09d43517e6fbcbd8e22408e5a1262209a1c4fe))
- Always ensure the stream starts as below 720p ([#1497](https://github.com/stoatchat/for-web/issues/1497)) ([f30e7cd](https://github.com/stoatchat/for-web/commit/f30e7cd7b42b4e6a9465ec500f5a6b759e110ecb))
- emoji/gif picker search input cannot regain focus ([#1502](https://github.com/stoatchat/for-web/issues/1502)) ([52932fe](https://github.com/stoatchat/for-web/commit/52932fe27be6a4082a72a966c73340b35e74c9f6))
- icons showing up incorrectly ([#1500](https://github.com/stoatchat/for-web/issues/1500)) ([86674a2](https://github.com/stoatchat/for-web/commit/86674a21f1fcd9ee21fa3bcfeb34fa6a866f12aa))
- Increase autocomplete box size ([#911](https://github.com/stoatchat/for-web/issues/911)) ([c1cdf9d](https://github.com/stoatchat/for-web/commit/c1cdf9d21319a2fddcf0ced7ba80a3280d8b4249))
- Make device not go to sleep while in a call ([#1498](https://github.com/stoatchat/for-web/issues/1498)) ([7a3d22d](https://github.com/stoatchat/for-web/commit/7a3d22d9828a36e3dafb4072cbdb42e4c2c60c81))
- make file paste/drop respect permissions ([#1225](https://github.com/stoatchat/for-web/issues/1225)) ([065252f](https://github.com/stoatchat/for-web/commit/065252fc7bca8c60bca959c65f9e05421daebd54))
- Show each font in its own font ([ed51b00](https://github.com/stoatchat/for-web/commit/ed51b003fcb8bb06a0193d1b58c618935a7b418a))
- Show previews of fonts in the appearance menu font dropdowns ([#1454](https://github.com/stoatchat/for-web/issues/1454)) ([ed51b00](https://github.com/stoatchat/for-web/commit/ed51b003fcb8bb06a0193d1b58c618935a7b418a))
- unable to remove display name from profile ([#1493](https://github.com/stoatchat/for-web/issues/1493)) ([0846404](https://github.com/stoatchat/for-web/commit/0846404840dda679913a04af5bbd930c93789338))

## [0.15.0](https://github.com/stoatchat/for-web/compare/stoat-for-web-v0.14.1...stoat-for-web-v0.15.0) (2026-08-12)

### Features

- "add bot" on ProfileActions ([#1261](https://github.com/stoatchat/for-web/issues/1261)) ([2df4d1a](https://github.com/stoatchat/for-web/commit/2df4d1acf9da831a811ac538e085462500bea6f0))
- Add a virtual mic for linux wayland screen sharing ([#1438](https://github.com/stoatchat/for-web/issues/1438)) ([973cd4b](https://github.com/stoatchat/for-web/commit/973cd4b90d43880f5be154c041c21aa0e74a3daf))
- Add duration strings for easy translations ([#1452](https://github.com/stoatchat/for-web/issues/1452)) ([df747ce](https://github.com/stoatchat/for-web/commit/df747cefaac771326fd24657f9f44685816bdfde))
- Add voice input slider, add voice processor and update livekit-rnnoise-processor ([#1338](https://github.com/stoatchat/for-web/issues/1338)) ([55152e0](https://github.com/stoatchat/for-web/commit/55152e0217a56f08dec54a9f456bead8888c8b45))
- Instance context to enable routes and reactivity w/ consistent interface ([#1315](https://github.com/stoatchat/for-web/issues/1315)) ([1c6dd0d](https://github.com/stoatchat/for-web/commit/1c6dd0d5d2fbbf4a97f8eccc6d2ec4af3523d134))
- overhaul role management ui ([#1444](https://github.com/stoatchat/for-web/issues/1444)) ([65add39](https://github.com/stoatchat/for-web/commit/65add39c377277104aa506e293dece1bfede5577))
- show bot owner on profile cards when applicable ([#1016](https://github.com/stoatchat/for-web/issues/1016)) ([ecfb740](https://github.com/stoatchat/for-web/commit/ecfb740bbb9884985971588d69c2d66b94cd9a17))
- show file size limits where applicable ([#884](https://github.com/stoatchat/for-web/issues/884)) ([0bb5166](https://github.com/stoatchat/for-web/commit/0bb51665e97e4ab52898a3912f96d6ca12c2e606))
- update icons to symbols in more places ([#1445](https://github.com/stoatchat/for-web/issues/1445)) ([54f7270](https://github.com/stoatchat/for-web/commit/54f727095ec4a90ce988b408f1b0d9b5baf70b5b))

### Bug Fixes

- add MFA verification flow to email change modal ([#1432](https://github.com/stoatchat/for-web/issues/1432)) ([3ce44a7](https://github.com/stoatchat/for-web/commit/3ce44a7a144a81aec8836011ed358ed74e823939))
- client locks up when using channel/server up and down keybinds ([#1469](https://github.com/stoatchat/for-web/issues/1469)) ([207b883](https://github.com/stoatchat/for-web/commit/207b883a5b3eef277c7cf634212cb78b99045bbd))
- cursor not visible in texteditor2 code blocks ([#1473](https://github.com/stoatchat/for-web/issues/1473)) ([cedd69e](https://github.com/stoatchat/for-web/commit/cedd69e3751b4e12722a1d23e3768c7f7f84d915))
- cursor not visible in texteditor2 codeblocks ([cedd69e](https://github.com/stoatchat/for-web/commit/cedd69e3751b4e12722a1d23e3768c7f7f84d915))
- don't crash rendering messages that produce no markdown outpu ([e8761fd](https://github.com/stoatchat/for-web/commit/e8761fdb479c2fdab1f402a50c9e0c9cfb836ccd)), closes [#459](https://github.com/stoatchat/for-web/issues/459)
- don't crash rendering messages that produce no markdown output ([#1459](https://github.com/stoatchat/for-web/issues/1459)) ([e8761fd](https://github.com/stoatchat/for-web/commit/e8761fdb479c2fdab1f402a50c9e0c9cfb836ccd))
- don't reopen the authenticator setup modal over its own error ([#1463](https://github.com/stoatchat/for-web/issues/1463)) ([4e6988a](https://github.com/stoatchat/for-web/commit/4e6988a3ab5478edacdae86e152b317b68aec5b6))
- Downgrade VITE_HOST exception to error, use an api check ([#1471](https://github.com/stoatchat/for-web/issues/1471)) ([aec1f2f](https://github.com/stoatchat/for-web/commit/aec1f2f85ff5ce0d5234ebcc1d8846e6af860c09))
- Fix memory leak w/ new timer system in State ([#1460](https://github.com/stoatchat/for-web/issues/1460)) ([e6b0a1c](https://github.com/stoatchat/for-web/commit/e6b0a1cea1e87e2e953bf43d28a219c3c1ca64f0))
- **instance:** Docker build injection fail ([#1442](https://github.com/stoatchat/for-web/issues/1442)) ([84194ea](https://github.com/stoatchat/for-web/commit/84194eae4c1497d8337acfa356495237b3fb93a5))
- **instance:** Don't jump back to New Tab page on first-load backend connect error ([#1443](https://github.com/stoatchat/for-web/issues/1443)) ([7844284](https://github.com/stoatchat/for-web/commit/784428494190da6f197c08e237e7f3a14e5d6ab0))
- **instance:** Stoat host check bug ([#1462](https://github.com/stoatchat/for-web/issues/1462)) ([f2d4199](https://github.com/stoatchat/for-web/commit/f2d41996bb9162df72a91fe4516bb21005127528))
- keybind input queue not clearing when focus is dropped ([#1484](https://github.com/stoatchat/for-web/issues/1484)) ([dd1cd5a](https://github.com/stoatchat/for-web/commit/dd1cd5a716bc42607c209195e0994dfe4862f102))
- PWA mobile rotation-lock fix & system bar theme color ([#1364](https://github.com/stoatchat/for-web/issues/1364)) ([1bc31a6](https://github.com/stoatchat/for-web/commit/1bc31a6560a4add112f6cdad0b11bc8d1b597799))
- Remove the lingui submodule ([#1476](https://github.com/stoatchat/for-web/issues/1476)) ([2da772c](https://github.com/stoatchat/for-web/commit/2da772c65d398834c57e1c02d1ff7a6759ed1031))
- Remove the lingui submodule because i forgor ([2da772c](https://github.com/stoatchat/for-web/commit/2da772c65d398834c57e1c02d1ff7a6759ed1031))
- Update service worker precache with new locales ([#1451](https://github.com/stoatchat/for-web/issues/1451)) ([4636634](https://github.com/stoatchat/for-web/commit/46366344b2b0d625c78f94ddecc6a8488a317d73))
- wrong order of cards in UserCard ([#1480](https://github.com/stoatchat/for-web/issues/1480)) ([fbca76c](https://github.com/stoatchat/for-web/commit/fbca76ca75de8998e7732b82411bd5f5f06bff7a))

## [0.14.1](https://github.com/stoatchat/for-web/compare/stoat-for-web-v0.14.0...stoat-for-web-v0.14.1) (2026-08-01)

### Bug Fixes

- Add file size validation and emoji name validation ([#1423](https://github.com/stoatchat/for-web/issues/1423)) ([8310119](https://github.com/stoatchat/for-web/commit/8310119cf928c6960024142b80905ee29b7ff2f6))
- Add image type filter to image inputs, export type from draft ([#1422](https://github.com/stoatchat/for-web/issues/1422)) ([9322cd2](https://github.com/stoatchat/for-web/commit/9322cd21204efd11f92405487203e3151dffa256))
- Add no cache to the index.html to force cache busting ([#1416](https://github.com/stoatchat/for-web/issues/1416)) ([951676c](https://github.com/stoatchat/for-web/commit/951676ca18a61fa9b966adbc6913d582912ade1f))
- Enable MFA modal is now cancelable ([#1417](https://github.com/stoatchat/for-web/issues/1417)) ([0f41f87](https://github.com/stoatchat/for-web/commit/0f41f871ab53ec779b0e75582303c9f69777eac4))
- HTML formatting ([#1427](https://github.com/stoatchat/for-web/issues/1427)) ([7a60989](https://github.com/stoatchat/for-web/commit/7a60989767c643c772371b3d64d3af808db76b76))
- Make messages non-selectable on ios to enable context menus ([#1418](https://github.com/stoatchat/for-web/issues/1418)) ([025346d](https://github.com/stoatchat/for-web/commit/025346dfb891d1bfc2de22c0090563ef447ecfc5))
- Make the mute icon not red when streaming your own stream ([#1420](https://github.com/stoatchat/for-web/issues/1420)) ([995cc2f](https://github.com/stoatchat/for-web/commit/995cc2fdabfd18dc395fdb4c571406d9363fa402))
- **messaging:** show edited indicator in compact mode ([#1424](https://github.com/stoatchat/for-web/issues/1424)) ([3dfd9c0](https://github.com/stoatchat/for-web/commit/3dfd9c0313e50865ea81cb61481104dc7b355f8a)), closes [#1337](https://github.com/stoatchat/for-web/issues/1337)
- Pip will no longer error when exiting call ([#1421](https://github.com/stoatchat/for-web/issues/1421)) ([0c8473f](https://github.com/stoatchat/for-web/commit/0c8473f536429ac16ab538cf0d9c730c7222d661))
- Sometimes I18n provider would load before activate ([#1413](https://github.com/stoatchat/for-web/issues/1413)) ([cb49651](https://github.com/stoatchat/for-web/commit/cb4965162c17266688fec5d9931705bb5bec552b))
- wrong text colour on the emoji info thingy ([#1411](https://github.com/stoatchat/for-web/issues/1411)) ([c7d39d1](https://github.com/stoatchat/for-web/commit/c7d39d1feacf2eeaeddfd5a0ff95e69d7aa8d9c0))

## [0.14.0](https://github.com/stoatchat/for-web/compare/stoat-for-web-v0.13.1...stoat-for-web-v0.14.0) (2026-07-28)

### Features

- Add create channel/category opts to respective context menus ([#1076](https://github.com/stoatchat/for-web/issues/1076)) ([8992d07](https://github.com/stoatchat/for-web/commit/8992d079c39099666fb5c073146b3d7a18ee25d2))
- add emoji name and where it is from at the bottom of emoji picker ([#1289](https://github.com/stoatchat/for-web/issues/1289)) ([54b6631](https://github.com/stoatchat/for-web/commit/54b6631bc95d5e4025f7083aeb5079a5c46fec03))
- edit bot username from bot management ui ([#1386](https://github.com/stoatchat/for-web/issues/1386)) ([99e7c6b](https://github.com/stoatchat/for-web/commit/99e7c6b7784ab5471d5c6b3cff569a3ab10cd6c2))

### Bug Fixes

- ability to send DM's to bots ([#1409](https://github.com/stoatchat/for-web/issues/1409)) ([0004174](https://github.com/stoatchat/for-web/commit/0004174e79cb71621992fd96f2f674eb59db9d0d))
- cache material symbols to prevent them from breaking on bad conn ([#1303](https://github.com/stoatchat/for-web/issues/1303)) ([d17b1ea](https://github.com/stoatchat/for-web/commit/d17b1ea35696303461b379dde77ea965310e7f95))
- Don't error out if one of your livekit nodes is down ([#1403](https://github.com/stoatchat/for-web/issues/1403)) ([270c53d](https://github.com/stoatchat/for-web/commit/270c53d96f564070e00cb464c072f8c11208415b))
- Fix bio reactivity in profile editing for users and bots ([#1387](https://github.com/stoatchat/for-web/issues/1387)) ([d078535](https://github.com/stoatchat/for-web/commit/d0785351e700882c0ea5c94e40b73ee6757d38f7))
- Fix fullscreen logic in voice calls to allow context menus ([#1398](https://github.com/stoatchat/for-web/issues/1398)) ([71b35e4](https://github.com/stoatchat/for-web/commit/71b35e4e09eca502d982ebfba2d58d9e98e4ca4f))
- Fix keyboard flicker via VirtualKeyboard API ([#1375](https://github.com/stoatchat/for-web/issues/1375)) ([22affad](https://github.com/stoatchat/for-web/commit/22affad09afa45da86eb76b733c87db6c5c2252c))
- hide avatar and pronoun fields in edit identity modal if not self ([#1408](https://github.com/stoatchat/for-web/issues/1408)) ([45de132](https://github.com/stoatchat/for-web/commit/45de1326c6831dd54e53e7a34311fad8a53324e2))
- IOS context menus work now ([#1400](https://github.com/stoatchat/for-web/issues/1400)) ([e03b5d7](https://github.com/stoatchat/for-web/commit/e03b5d7558ac0a960c6aed96eacb25a4277c886a))
- Jump ui to last message when pressing up to edit last message ([#1390](https://github.com/stoatchat/for-web/issues/1390)) ([60ecb51](https://github.com/stoatchat/for-web/commit/60ecb515d1e035de20292209a21b3625f014987a))
- Links in spoilers & multi-line spoilers ([#1056](https://github.com/stoatchat/for-web/issues/1056)) ([581c89b](https://github.com/stoatchat/for-web/commit/581c89b1d9c55bda1a3759978c78a25e72890854))
- Make copy file link and open file use preview url ([#1389](https://github.com/stoatchat/for-web/issues/1389)) ([57cbfe5](https://github.com/stoatchat/for-web/commit/57cbfe5e20711b4a45837f28dff4e2ce2baf4368))
- Minify PandaCSS & Switch to Terser ([#1406](https://github.com/stoatchat/for-web/issues/1406)) ([38ab7e0](https://github.com/stoatchat/for-web/commit/38ab7e07450fc12b317f0dcd76c1be73666f170f))
- Move server list syncing to TextChannel to fix unable to @ members ([#1392](https://github.com/stoatchat/for-web/issues/1392)) ([ffafe8e](https://github.com/stoatchat/for-web/commit/ffafe8ee40e4321c51270d6f11800d56e073f7a1))
- No longer logs out in dev sometimes ([#1407](https://github.com/stoatchat/for-web/issues/1407)) ([0b5b95e](https://github.com/stoatchat/for-web/commit/0b5b95e439f4a238e253e7b13c5c964f46064e88))
- Partially fix autocomplete, still broken for some plugins ([#1396](https://github.com/stoatchat/for-web/issues/1396)) ([0cfe9f1](https://github.com/stoatchat/for-web/commit/0cfe9f1ff9ae5ea0660de2aea78a21e97a412d34))
- PWA scope is set to "" in non-production builds ([#1376](https://github.com/stoatchat/for-web/issues/1376)) ([fc30735](https://github.com/stoatchat/for-web/commit/fc3073575dc66fe3303a910c15e8c4c1cd02eab1))
- Remove console log for notifications, they work fine now ([#1399](https://github.com/stoatchat/for-web/issues/1399)) ([300699b](https://github.com/stoatchat/for-web/commit/300699b766a0d0a521fb356a7a1f8a76fe9dfd0b))
- Update pronouns UI to be a little more gooder ([#1405](https://github.com/stoatchat/for-web/issues/1405)) ([7bde584](https://github.com/stoatchat/for-web/commit/7bde584261b7c659598aa833295ee15d8ca43935))
- Update stoat.js and send MFA ticket to session delete ([#1388](https://github.com/stoatchat/for-web/issues/1388)) ([42a9292](https://github.com/stoatchat/for-web/commit/42a929290a4e000e1fca9dc3c4baf87bac79e729))
- Use admin.stoatinternal.com for admin links ([#1394](https://github.com/stoatchat/for-web/issues/1394)) ([3821f29](https://github.com/stoatchat/for-web/commit/3821f299414c828316fb39673290f69edae4bd95))
- User profile is clickable again ([#1401](https://github.com/stoatchat/for-web/issues/1401)) ([7ff8816](https://github.com/stoatchat/for-web/commit/7ff88162ad4d32e6c670c4d6f8dac3138f685aa6))
- You can click user card buttons again ([#1404](https://github.com/stoatchat/for-web/issues/1404)) ([56f5d7b](https://github.com/stoatchat/for-web/commit/56f5d7b8b607c12fd912260b7da0ab27fcd68117))

## [0.13.1](https://github.com/stoatchat/for-web/compare/stoat-for-web-v0.13.0...stoat-for-web-v0.13.1) (2026-07-23)

### Bug Fixes

- Correct message preview color in Appearance menu & Add pronouns ([#1368](https://github.com/stoatchat/for-web/issues/1368)) ([11c851f](https://github.com/stoatchat/for-web/commit/11c851fc8c469540d31308d88c4410a255c7e6ae))
- remove marginInlineStart(70px) when opened in a macOS browser ([#1367](https://github.com/stoatchat/for-web/issues/1367)) ([a0f0231](https://github.com/stoatchat/for-web/commit/a0f0231706bd499290a9e1ad3b903564b02ddec9))
- Update livekit sdk to get restrictOwnAudio for screenshare ([#1360](https://github.com/stoatchat/for-web/issues/1360)) ([13c346a](https://github.com/stoatchat/for-web/commit/13c346a69970ecb218668ff86bd3264af9d5ae38))

## [0.13.0](https://github.com/stoatchat/for-web/compare/stoat-for-web-v0.12.1...stoat-for-web-v0.13.0) (2026-07-21)

### Features

- add pronouns ([#1340](https://github.com/stoatchat/for-web/issues/1340)) ([16cf0e2](https://github.com/stoatchat/for-web/commit/16cf0e275d21bced5fc14c8467bcd7475f91fe61))
- pin message modal ([#1270](https://github.com/stoatchat/for-web/issues/1270)) ([c692b9d](https://github.com/stoatchat/for-web/commit/c692b9d69d81f8f75478e0594bffb8cdcfc7bbcd))

### Bug Fixes

- Hopefully fix translations so they can finally work again? ([#1353](https://github.com/stoatchat/for-web/issues/1353)) ([d2ece96](https://github.com/stoatchat/for-web/commit/d2ece968c5a1f6b48bd3e5a2382fe53a32d85fe2))
- Remove draft log ([#1363](https://github.com/stoatchat/for-web/issues/1363)) ([d441c72](https://github.com/stoatchat/for-web/commit/d441c72e3f735f4e5a532ddd2d4464332a2ecd22))

## [0.12.1](https://github.com/stoatchat/for-web/compare/stoat-for-web-v0.12.0...stoat-for-web-v0.12.1) (2026-07-18)

### Bug Fixes

- Add pwa_scope variable to dockerfile ([#1351](https://github.com/stoatchat/for-web/issues/1351)) ([3db55f3](https://github.com/stoatchat/for-web/commit/3db55f36da32ca996fa418e7770920ce8265be49))

## [0.12.0](https://github.com/stoatchat/for-web/compare/stoat-for-web-v0.11.0...stoat-for-web-v0.12.0) (2026-07-17)

### Features

- Add a latency checker for all available livekit nodes and choose ([64bdbbb](https://github.com/stoatchat/for-web/commit/64bdbbbac47046fd0dead3391d526bd5b7c91820))

### Bug Fixes

- Add a latency checker for all available livekit nodes and choose ([#1345](https://github.com/stoatchat/for-web/issues/1345)) ([64bdbbb](https://github.com/stoatchat/for-web/commit/64bdbbbac47046fd0dead3391d526bd5b7c91820))

## [0.11.0](https://github.com/stoatchat/for-web/compare/stoat-for-web-v0.10.0...stoat-for-web-v0.11.0) (2026-07-15)

### Features

- add legal links to the settings page ([#1288](https://github.com/stoatchat/for-web/issues/1288)) ([19866fc](https://github.com/stoatchat/for-web/commit/19866fc3209828dbe2a66121ae3a6679eca3d673))
- helpful loading screen ([#1327](https://github.com/stoatchat/for-web/issues/1327)) ([a9dde04](https://github.com/stoatchat/for-web/commit/a9dde041d6b4d1d77443571a72cf5631c0eda58f))
- Show an icon when users are in voice, video, or screenshare ([#1324](https://github.com/stoatchat/for-web/issues/1324)) ([9d5028c](https://github.com/stoatchat/for-web/commit/9d5028cc5290b8868a952aa0fd7967a4a42bf3e9))
- show the message that is being deleted ([#1320](https://github.com/stoatchat/for-web/issues/1320)) ([fa1a99f](https://github.com/stoatchat/for-web/commit/fa1a99fbc857df5b8d3c46f8b679eb590f044ec8))

### Bug Fixes

- Allow overwriting pwa scope for production ([#1343](https://github.com/stoatchat/for-web/issues/1343)) ([551f07e](https://github.com/stoatchat/for-web/commit/551f07ef425bfd230ec2efbc1aae1576fbfd7431))
- clicking message on profiles and context menu should work now ([#1334](https://github.com/stoatchat/for-web/issues/1334)) ([45134ba](https://github.com/stoatchat/for-web/commit/45134ba647080fba774a3efcc98498197c96ea39))
- Make gifbox videos embed correctly ([#1329](https://github.com/stoatchat/for-web/issues/1329)) ([035a385](https://github.com/stoatchat/for-web/commit/035a38563cf67ad8af3824a1d32437ea7031f431))
- user could report priviledged accounts ([#1319](https://github.com/stoatchat/for-web/issues/1319)) ([9405255](https://github.com/stoatchat/for-web/commit/94052551cc5507a288069fae6ec551ed47a52d24))

## [0.10.0](https://github.com/stoatchat/for-web/compare/stoat-for-web-v0.9.1...stoat-for-web-v0.10.0) (2026-06-30)

### Features

- add ability to copy links from messages ([#1161](https://github.com/stoatchat/for-web/issues/1161)) ([ff8f37d](https://github.com/stoatchat/for-web/commit/ff8f37d735b2cbcd2cd4757e10b49f312e6a851f))
- Add TranslatedError and use it in register error ([#1317](https://github.com/stoatchat/for-web/issues/1317)) ([dc17de0](https://github.com/stoatchat/for-web/commit/dc17de083bceb954bb798c45b9cf0b3a7b43f5ee))
- android nag screen ([#1276](https://github.com/stoatchat/for-web/issues/1276)) ([96f48f6](https://github.com/stoatchat/for-web/commit/96f48f68f5228d2b384d86e2f5d99c6ddf236a05))
- implement server sidebar in EmojiPicker ([#1250](https://github.com/stoatchat/for-web/issues/1250)) ([c51bbc3](https://github.com/stoatchat/for-web/commit/c51bbc331b03fb717d6b533328970a370de1bc8a))
- make gif picker ready for the box ([#1295](https://github.com/stoatchat/for-web/issues/1295)) ([fb7fe04](https://github.com/stoatchat/for-web/commit/fb7fe040c3cc1b9c44b6990ca2d4c10370f73275))
- Mobile UI for web ([#835](https://github.com/stoatchat/for-web/issues/835)) ([5765187](https://github.com/stoatchat/for-web/commit/57651874172fc31ce713c761d03465072ab530f1))

### Bug Fixes

- Add a confirmation snackbar for when changing your password ([#1306](https://github.com/stoatchat/for-web/issues/1306)) ([df89f31](https://github.com/stoatchat/for-web/commit/df89f319f83f739958f444f22e246bab2fea3a79))
- Add lingui extract to dockerfile ([#1291](https://github.com/stoatchat/for-web/issues/1291)) ([54ac572](https://github.com/stoatchat/for-web/commit/54ac572278a4c7c8dde9e0619d2cd653dccdb895))
- collected messages array staying on preemt breaking chat ([#1310](https://github.com/stoatchat/for-web/issues/1310)) ([6c24e46](https://github.com/stoatchat/for-web/commit/6c24e46d0d0d8ad855dff0ab5486b3c09e899d98))
- defean typo ([#1285](https://github.com/stoatchat/for-web/issues/1285)) ([a52c2a9](https://github.com/stoatchat/for-web/commit/a52c2a94a2fe2cfd19463657386699e0b40cd58f))
- double divider in user context menu for bots ([#1260](https://github.com/stoatchat/for-web/issues/1260)) ([e7df477](https://github.com/stoatchat/for-web/commit/e7df4777cd0bffd7b8069a02d11ba1c2802accfd))
- Enable PWA for dev build for testing ([2b50b0d](https://github.com/stoatchat/for-web/commit/2b50b0d58c83099d4b6868bb1c14d675e059bdb8))
- Make collected messages only collect if channel matches ([#1294](https://github.com/stoatchat/for-web/issues/1294)) ([cef4c0f](https://github.com/stoatchat/for-web/commit/cef4c0fe3374d5228d52f15bdb4d7c85040fb08b))
- Make dockerfile copy packages before installing ([#1284](https://github.com/stoatchat/for-web/issues/1284)) ([7f9d285](https://github.com/stoatchat/for-web/commit/7f9d285fede2b73e5cd6158d02e603ca290901e1))
- make feedback links and language contribute links work ([#1304](https://github.com/stoatchat/for-web/issues/1304)) ([dce8941](https://github.com/stoatchat/for-web/commit/dce89411f9c9732d592b525f0f09f272df8f4cd4))
- Make the message box fetch messages on reconnect ([#1305](https://github.com/stoatchat/for-web/issues/1305)) ([558ebd1](https://github.com/stoatchat/for-web/commit/558ebd14bd5d851f82bf099b4d3bbc81908c24a1))
- Messages should now show up if you send a message viewing history ([#1286](https://github.com/stoatchat/for-web/issues/1286)) ([30e0306](https://github.com/stoatchat/for-web/commit/30e03068f4dada6eaffb75d43bf51dfd73c6292b))
- More efficient CSS breakpoints & adjusted breakpoints to match Material specs ([#1273](https://github.com/stoatchat/for-web/issues/1273)) ([9e73700](https://github.com/stoatchat/for-web/commit/9e737009d583b20bb17cada96d1fbf831ca416e8))
- play GIFs inline on iOS instead of forcing fullscreen ([#1290](https://github.com/stoatchat/for-web/issues/1290)) ([ac87ebb](https://github.com/stoatchat/for-web/commit/ac87ebb2eaf954ba50866937afe303fc4b5625c0))
- Profile modal not opening on mobile & not always closing ([#1311](https://github.com/stoatchat/for-web/issues/1311)) ([fbe11c9](https://github.com/stoatchat/for-web/commit/fbe11c96d8f7bf615eb805921ff8270e06334117))
- Profile modal not opening on mobile w/ touch & not closing when pressing Message or Edit Profile ([fbe11c9](https://github.com/stoatchat/for-web/commit/fbe11c96d8f7bf615eb805921ff8270e06334117))
- slowmode timer goes to 0 now, and shows up above replies ([#1282](https://github.com/stoatchat/for-web/issues/1282)) ([312d6e6](https://github.com/stoatchat/for-web/commit/312d6e6ebebd9beb353ae5ff0eed0b3f803be58e))
- stop system messages from being reportable ([#1262](https://github.com/stoatchat/for-web/issues/1262)) ([5c3da83](https://github.com/stoatchat/for-web/commit/5c3da83d460400cc608afcc2bb5a898348bd2c37))
- use correct length check for mutual groups ([#1254](https://github.com/stoatchat/for-web/issues/1254)) ([d42da62](https://github.com/stoatchat/for-web/commit/d42da62ff91030e96f0b7b6ab125adb1cf616779))
- use correct query in groups length ([d42da62](https://github.com/stoatchat/for-web/commit/d42da62ff91030e96f0b7b6ab125adb1cf616779))
- use override switch for server wide role permissions ([#1313](https://github.com/stoatchat/for-web/issues/1313)) ([8432dca](https://github.com/stoatchat/for-web/commit/8432dca1de12adbda7fb177a9639704a45fa848f))
- use u200B instead of uF800 ([#1268](https://github.com/stoatchat/for-web/issues/1268)) ([684a46c](https://github.com/stoatchat/for-web/commit/684a46c9ecd83f388e29f984dc49f952e6e20de8))

## [0.9.1](https://github.com/stoatchat/for-web/compare/stoat-for-web-v0.9.0...stoat-for-web-v0.9.1) (2026-06-20)

### Bug Fixes

- Add base path to service worker registration check ([#1279](https://github.com/stoatchat/for-web/issues/1279)) ([c3f91f9](https://github.com/stoatchat/for-web/commit/c3f91f9779888efc24e94c27c652bfaa3c2f2723))
- Pass atEnd as a signal to fix acks when clicking on a channel ([#1281](https://github.com/stoatchat/for-web/issues/1281)) ([0f3d024](https://github.com/stoatchat/for-web/commit/0f3d024e49c91099fca29fe3a4a4ad8f85c47799))

## [0.9.0](https://github.com/stoatchat/for-web/compare/stoat-for-web-v0.8.0...stoat-for-web-v0.9.0) (2026-06-19)

### Features

- add gif providers regex to detect gif providers ([#1243](https://github.com/stoatchat/for-web/issues/1243)) ([26b248e](https://github.com/stoatchat/for-web/commit/26b248e0ea3f8a886e5e3071aa97929fa555b7c3))
- add NFKC normalization to autocomplete ([#1267](https://github.com/stoatchat/for-web/issues/1267)) ([79dc800](https://github.com/stoatchat/for-web/commit/79dc800e8c5f06d6e5b655c36028088b664e1995))
- add toggle for password field visibility ([#1252](https://github.com/stoatchat/for-web/issues/1252)) ([57dbb08](https://github.com/stoatchat/for-web/commit/57dbb087eb1f4df4c877d003fcc6d5ccff07ae6a))
- add toggle for password visibility ([57dbb08](https://github.com/stoatchat/for-web/commit/57dbb087eb1f4df4c877d003fcc6d5ccff07ae6a))

### Bug Fixes

- add missing onSuccess to DeleteRole.tsx ([#1248](https://github.com/stoatchat/for-web/issues/1248)) ([89e8705](https://github.com/stoatchat/for-web/commit/89e87057f652ee1270dd6fa27e0440b4e1fb1797))
- call logout request on logout ([#1197](https://github.com/stoatchat/for-web/issues/1197)) ([21c64ce](https://github.com/stoatchat/for-web/commit/21c64cedbeb52857f5c467e488a9dd7215edb52e))
- Force touch keyboard to resize content window on mobile ([#1253](https://github.com/stoatchat/for-web/issues/1253)) ([c399afd](https://github.com/stoatchat/for-web/commit/c399afdd9ee63d4efb22d8fd91e7f163cb394a0d))
- Persist 'member' prop from preview card to full profile view ([#1216](https://github.com/stoatchat/for-web/issues/1216)) ([54bb75b](https://github.com/stoatchat/for-web/commit/54bb75bd19a8f9672b3a624c1f74eac54350644d))
- prevent all invites from disappearing on deletion ([#1249](https://github.com/stoatchat/for-web/issues/1249)) ([9915ab0](https://github.com/stoatchat/for-web/commit/9915ab0f5cba647410667d289293a2a0dc2f1ecf))
- use `mise assets` for prod release ([#1278](https://github.com/stoatchat/for-web/issues/1278)) ([90f0fe8](https://github.com/stoatchat/for-web/commit/90f0fe8f73000fd50d55e4882d1cd46b1f9c79e3))

## [0.8.0](https://github.com/stoatchat/for-web/compare/stoat-for-web-v0.7.0...stoat-for-web-v0.8.0) (2026-06-16)

### Features

- Add push notifications to the service worker of the PWA ([#882](https://github.com/stoatchat/for-web/issues/882)) ([d5abc61](https://github.com/stoatchat/for-web/commit/d5abc61575b5b23a492fae2d323de5a734e6e2f0))
- add role icons to member sidebar ([#1194](https://github.com/stoatchat/for-web/issues/1194)) ([2f0c50a](https://github.com/stoatchat/for-web/commit/2f0c50af7dee26bb2e2ead39f51633ac184f3123))
- add screenshare audio with muting capabilities ([#1055](https://github.com/stoatchat/for-web/issues/1055)) ([f44c42f](https://github.com/stoatchat/for-web/commit/f44c42f6f7c7b3ba14147bcd08dd786831c6fb7e))
- Add sounds ([#1206](https://github.com/stoatchat/for-web/issues/1206)) ([5b51f05](https://github.com/stoatchat/for-web/commit/5b51f05d9f51e6d2c530e9f0ca40cd60eb5d1599))
- Device resize hooks (prep for Mobile/Tablet UI) ([#1196](https://github.com/stoatchat/for-web/issues/1196)) ([ffc1e4e](https://github.com/stoatchat/for-web/commit/ffc1e4eec9a3551fc535455343b3ef0d96374ea7))
- slowmode in text channels ([#1166](https://github.com/stoatchat/for-web/issues/1166)) ([291950b](https://github.com/stoatchat/for-web/commit/291950b61b3e63f58e13686cd1cbe3c6cfccd233))
- Video device option in voice settings ([#1086](https://github.com/stoatchat/for-web/issues/1086)) ([45b7a96](https://github.com/stoatchat/for-web/commit/45b7a9613e4741ba828280756daff54c1f93cbc2))
- Voice Call Button in header ([#1025](https://github.com/stoatchat/for-web/issues/1025)) ([5c91d55](https://github.com/stoatchat/for-web/commit/5c91d550a64e0b717de155becf28f265e987f73c))

### Bug Fixes

- Add button action timeout to solve click-through issue on touch devices ([#1092](https://github.com/stoatchat/for-web/issues/1092)) ([3faddcc](https://github.com/stoatchat/for-web/commit/3faddcce38d721e168357c8b46dae73b6e8ff656))
- Config fixes for TSConfig root dir & VSCode search ignores ([#1195](https://github.com/stoatchat/for-web/issues/1195)) ([fbd65f5](https://github.com/stoatchat/for-web/commit/fbd65f566d94f1234ee8cdc0350aa64e71b2e8d9))
- Don't show video option if video is off ([#1219](https://github.com/stoatchat/for-web/issues/1219)) ([f979a22](https://github.com/stoatchat/for-web/commit/f979a222b9729626431a6c75962c6003a78b81d1))
- Failing build due to TS possible null error ([#1247](https://github.com/stoatchat/for-web/issues/1247)) ([0acdff6](https://github.com/stoatchat/for-web/commit/0acdff680aebcbf902be55137ce4424c60957bac))
- Fix regression for member side bar caching ([#1220](https://github.com/stoatchat/for-web/issues/1220)) ([ad6e0e2](https://github.com/stoatchat/for-web/commit/ad6e0e2e5a86809818ea700b769e148d954cd7b2))
- Make dialogs appear above User Card & User Profile, modals consistently auto-dismiss User Card ([#1029](https://github.com/stoatchat/for-web/issues/1029)) ([29b053c](https://github.com/stoatchat/for-web/commit/29b053cd4da0416015383d23f91a8d341c6697b6))
- message replies with attachments ([#1265](https://github.com/stoatchat/for-web/issues/1265)) ([e81ad16](https://github.com/stoatchat/for-web/commit/e81ad167b6547428fc0da831b9d7e707fb8b115d))
- monospace and interface font not being saved ([#1036](https://github.com/stoatchat/for-web/issues/1036)) ([967d727](https://github.com/stoatchat/for-web/commit/967d72766ef7ee24296b3ab4b3b8e4b151d6b732))
- Mute users when they deafen ([#1210](https://github.com/stoatchat/for-web/issues/1210)) ([1abb9e3](https://github.com/stoatchat/for-web/commit/1abb9e3f67732d058e7281aad3b5a0c85e026280))
- Off-center loading progress wheel is now nice n centered ([#1200](https://github.com/stoatchat/for-web/issues/1200)) ([e76cb3b](https://github.com/stoatchat/for-web/commit/e76cb3baf8a4c0a0ba47ca81a7ea5e3d9b8a91c6))
- prevent edited message from saving with the same content ([#1221](https://github.com/stoatchat/for-web/issues/1221)) ([d50a97c](https://github.com/stoatchat/for-web/commit/d50a97c3ede7ecf46886978033eb5e94cc763c78))
- **profile:** avatar toggle closes status menu properly ([#1126](https://github.com/stoatchat/for-web/issues/1126)) ([09e6d16](https://github.com/stoatchat/for-web/commit/09e6d16f700488c245a4edfb4344e486b41b94de))
- role icons not removing when pressing save ([#1192](https://github.com/stoatchat/for-web/issues/1192)) ([e36b909](https://github.com/stoatchat/for-web/commit/e36b9092fd50696a543f6293a2a5953ae8244805))
- Spacing around emoji/link/markdown in reply preview ([#1022](https://github.com/stoatchat/for-web/issues/1022)) ([8ca71f2](https://github.com/stoatchat/for-web/commit/8ca71f2a6c5d8faf0531fe337594408b7ce91879))
- Strip HTML from error strings ([#1059](https://github.com/stoatchat/for-web/issues/1059)) ([308f411](https://github.com/stoatchat/for-web/commit/308f411a4bbcfd0f4f70b4c80ac755ffc7d5c521))
- Update resize observer implementation in VoiceCallCard ([#1218](https://github.com/stoatchat/for-web/issues/1218)) ([3f36e8a](https://github.com/stoatchat/for-web/commit/3f36e8ad351185e819ed0e779422770c639d6fc4))
- Use a much more acceptable sound for message notifications ([#1259](https://github.com/stoatchat/for-web/issues/1259)) ([4bf46dc](https://github.com/stoatchat/for-web/commit/4bf46dcf7bd1cff16dbc3a65729ab822d474ad0b))
- Use correct formatter, remove bad line from tsconfig.json ([829edf2](https://github.com/stoatchat/for-web/commit/829edf29558c4b6f24195df75a9d2b454616935b))

### Reverts

- "chore(deps): update dependency @lezer/highlight to v1.2.3" ([#1242](https://github.com/stoatchat/for-web/issues/1242)) ([4bbc06c](https://github.com/stoatchat/for-web/commit/4bbc06c5e2e37c38caee5275c0dee3bd64a05966))

## [0.7.0](https://github.com/stoatchat/for-web/compare/stoat-for-web-v0.6.0...stoat-for-web-v0.7.0) (2026-05-21)

### Features

- changelogs ([#1175](https://github.com/stoatchat/for-web/issues/1175)) ([e5ab20b](https://github.com/stoatchat/for-web/commit/e5ab20bda7a8b67c55255c937aeb13b9a959067a))
- role icons ([#1173](https://github.com/stoatchat/for-web/issues/1173)) ([ae04583](https://github.com/stoatchat/for-web/commit/ae0458349cf2f7568bf2cfa2e7c8148d7f00ed07))

### Bug Fixes

- bypass canSend() check if passing `useContent` for gifbox ([#1174](https://github.com/stoatchat/for-web/issues/1174)) ([f2649e2](https://github.com/stoatchat/for-web/commit/f2649e248090192e2f33c5072448a1795c04bd0c))
- Checkboxs firing multiple onClick events when nested inside a CategoryButton ([#937](https://github.com/stoatchat/for-web/issues/937)) ([2208cb9](https://github.com/stoatchat/for-web/commit/2208cb912216bc7db23a5a1efbcbcf5ba40d188f))
- focus the text box when typing anything but space ([44e7501](https://github.com/stoatchat/for-web/commit/44e7501c2d86d5c714e83a544751c90fe370b1d8))
- focus the text box when typing anything but space ([#1179](https://github.com/stoatchat/for-web/issues/1179)) ([44e7501](https://github.com/stoatchat/for-web/commit/44e7501c2d86d5c714e83a544751c90fe370b1d8))
- make remove all reactions action require ManageMessages permission ([#1150](https://github.com/stoatchat/for-web/issues/1150)) ([9a54a4d](https://github.com/stoatchat/for-web/commit/9a54a4de5212e8a65d16ac0d16312a98a41ed2c7))
- Make the sync store only update if remote is different than local ([#1031](https://github.com/stoatchat/for-web/issues/1031)) ([78facb8](https://github.com/stoatchat/for-web/commit/78facb83985e51739c1cc2a775809b4a601b9a38))
- remove member option was not showing correctly ([#1170](https://github.com/stoatchat/for-web/issues/1170)) ([5aba840](https://github.com/stoatchat/for-web/commit/5aba84040abd7c8f6fdb677e3df5f578d180dc1b))
- Render channel links as in app scope as well ([#1172](https://github.com/stoatchat/for-web/issues/1172)) ([96bfb69](https://github.com/stoatchat/for-web/commit/96bfb69ad20a6f45f3164978e55bc9c82d52e277))
- Sync settings on login instead of on load ([#1190](https://github.com/stoatchat/for-web/issues/1190)) ([f437ce5](https://github.com/stoatchat/for-web/commit/f437ce5a70023d9ae4fb8da80d6d776d2f4b7671))
- update emoji mapping generator to remove ALL varsels ([#1187](https://github.com/stoatchat/for-web/issues/1187)) ([a23c8dc](https://github.com/stoatchat/for-web/commit/a23c8dcee062426a5ec4f6b66f3a8ee408ce338f))

## [0.6.0](https://github.com/stoatchat/for-web/compare/stoat-for-web-v0.5.0...stoat-for-web-v0.6.0) (2026-05-16)

### Features

- Add an error for messages being too long and a countdown ([#1131](https://github.com/stoatchat/for-web/issues/1131)) ([e146e26](https://github.com/stoatchat/for-web/commit/e146e26167f5ef3aa5287674a2f30e6f1b22d47c))
- add message deletion options to ban member dialog ([#1128](https://github.com/stoatchat/for-web/issues/1128)) ([bb04578](https://github.com/stoatchat/for-web/commit/bb0457829da1a0be9c30c7336c2a5989c30b2c73))
- add snackbar UI component and directive ([#1146](https://github.com/stoatchat/for-web/issues/1146)) ([7da41cd](https://github.com/stoatchat/for-web/commit/7da41cd1add3874060e2065260286cc4f022432a))
- allow removing members from groups ([#1110](https://github.com/stoatchat/for-web/issues/1110)) ([aed01b8](https://github.com/stoatchat/for-web/commit/aed01b83132a1728a5d201f2f44694b56f57be28))
- quick access user profile and DM in context menu ([#989](https://github.com/stoatchat/for-web/issues/989)) ([748d140](https://github.com/stoatchat/for-web/commit/748d140ce00658a18136809af121ab87afd6c17e))
- screen picker for windows desktop screen sharing ([#1124](https://github.com/stoatchat/for-web/issues/1124)) ([7c1f1e6](https://github.com/stoatchat/for-web/commit/7c1f1e6ad0c7bd78f0ccdbaa67eca9e8b4ba207f))
- Screen share settings UI modal ([#1111](https://github.com/stoatchat/for-web/issues/1111)) ([84677f8](https://github.com/stoatchat/for-web/commit/84677f8f8f2b3c50fd7b012c0c9172b78f10ee7a))
- Use default upload file size limit from configuration ([#1130](https://github.com/stoatchat/for-web/issues/1130)) ([42071c2](https://github.com/stoatchat/for-web/commit/42071c24c6c3223d969e28a1ce53463bf5cb96b1))

### Bug Fixes

- [@mentions](https://github.com/mentions) in DMs show users not in the DM ([#1149](https://github.com/stoatchat/for-web/issues/1149)) ([8294108](https://github.com/stoatchat/for-web/commit/8294108f5441a833ec7cd2d6728b599913394b5a))
- also check if the member is the owner on UserProfileRoles.tsx ([#1053](https://github.com/stoatchat/for-web/issues/1053)) ([a7a70ee](https://github.com/stoatchat/for-web/commit/a7a70ee7ef0be019a26ebbfe05b2c42172c9958b))
- apply shared scrollbar styles to chat input ([0b94704](https://github.com/stoatchat/for-web/commit/0b94704c061dfacb8e0d1f7558ef0c920c52d8f6))
- autoscrolling bug on chrome and desktop when adding messages ([#1160](https://github.com/stoatchat/for-web/issues/1160)) ([60a6e5e](https://github.com/stoatchat/for-web/commit/60a6e5e5ea5b530781a190f68c2ec266c2deaa23))
- chat input custom scrollbar ([#1060](https://github.com/stoatchat/for-web/issues/1060)) ([0b94704](https://github.com/stoatchat/for-web/commit/0b94704c061dfacb8e0d1f7558ef0c920c52d8f6))
- fix translation for hide/show others ([99540ef](https://github.com/stoatchat/for-web/commit/99540eff494a861e8b4fe9e38b78df367863e504))
- Map edit message up keybind before default keybinds in texteditor2 ([#1159](https://github.com/stoatchat/for-web/issues/1159)) ([fca0570](https://github.com/stoatchat/for-web/commit/fca0570d21f8a73420559ed5797109fc861a8f2c))
- properly check if link is in scope of app ([#1037](https://github.com/stoatchat/for-web/issues/1037)) ([b42324b](https://github.com/stoatchat/for-web/commit/b42324bd194a5a2d81ab3c0a9b3a466826f55af6))
- Remove unused voice hook to fix lint error ([#1148](https://github.com/stoatchat/for-web/issues/1148)) ([80e8138](https://github.com/stoatchat/for-web/commit/80e81385c8e24640420687f73ce88605b27be29b))
- show friendly errors ([#1142](https://github.com/stoatchat/for-web/issues/1142)) ([ca39fda](https://github.com/stoatchat/for-web/commit/ca39fda3721b6a1ecd4e57fe7ee7d0ecc7029145))
- translate hide/show others correctly ([#1121](https://github.com/stoatchat/for-web/issues/1121)) ([99540ef](https://github.com/stoatchat/for-web/commit/99540eff494a861e8b4fe9e38b78df367863e504))
- Use 'new-password' field in account creation form ([#1052](https://github.com/stoatchat/for-web/issues/1052)) ([ef5428e](https://github.com/stoatchat/for-web/commit/ef5428eec624bb1a5ec4022a56adb464d6ca1fb9))

## [0.5.0](https://github.com/stoatchat/for-web/compare/stoat-for-web-v0.4.0...stoat-for-web-v0.5.0) (2026-04-12)

### Features

- Remember mic mute setting ([#1087](https://github.com/stoatchat/for-web/issues/1087)) ([899a6c1](https://github.com/stoatchat/for-web/commit/899a6c11bf8714fff31771926b7ad807301741d7))

### Bug Fixes

- drag indicator using wrong colour on dark mode ([#1094](https://github.com/stoatchat/for-web/issues/1094)) ([cfe0800](https://github.com/stoatchat/for-web/commit/cfe0800c866c303061e16f9502a9898d18002465))
- Make the invite code box not disabled to fix missing invite ([#1078](https://github.com/stoatchat/for-web/issues/1078)) ([336dce1](https://github.com/stoatchat/for-web/commit/336dce15d808a1590e982047c0f76768c44233b8))
- perfectly center notification badge number inside the DM list circle ([#1051](https://github.com/stoatchat/for-web/issues/1051)) ([df7ed0b](https://github.com/stoatchat/for-web/commit/df7ed0ba5a124fdfaa379bdc5b090caac5738b83))
- **scrollable:** only show scrollbar on hover when content overflows ([#1095](https://github.com/stoatchat/for-web/issues/1095)) ([d1344eb](https://github.com/stoatchat/for-web/commit/d1344eb3767f4353e459449cb7744355e88270e6))

## [0.4.0](https://github.com/stoatchat/for-web/compare/stoat-for-web-v0.3.0...stoat-for-web-v0.4.0) (2026-04-10)

### Features

- Accept autocomplete suggestion w/ tab ([#1003](https://github.com/stoatchat/for-web/issues/1003)) ([cfdbcd3](https://github.com/stoatchat/for-web/commit/cfdbcd37c096af390858383ef28ae6984a53edf6))
- Accept autocomplete suggestion w/ tab, or accept emoji with a seocnd ':' ([cfdbcd3](https://github.com/stoatchat/for-web/commit/cfdbcd37c096af390858383ef28ae6984a53edf6))
- add automatic gain control to voice processing options ([#953](https://github.com/stoatchat/for-web/issues/953)) ([b169f94](https://github.com/stoatchat/for-web/commit/b169f945682c191744a46ce4537a20e465d05fba))
- Add invite_only support, add invite code field ([#1013](https://github.com/stoatchat/for-web/issues/1013)) ([50e9a38](https://github.com/stoatchat/for-web/commit/50e9a38229cc58c630fb03736fbeff961b2a4b3e))
- Add Toggleable Enhanced Noise Suppression Using RNNoise ([#783](https://github.com/stoatchat/for-web/issues/783)) ([15c19df](https://github.com/stoatchat/for-web/commit/15c19df95390d01967089d3727c76ca4223aecdf))
- copy username from modal/card ([#1044](https://github.com/stoatchat/for-web/issues/1044)) ([2d91cca](https://github.com/stoatchat/for-web/commit/2d91cca7dade23a927e872b4b42078b540343e95))
- new voice ui better suited for video and screen share with focus feature ([#1090](https://github.com/stoatchat/for-web/issues/1090)) ([1dd3270](https://github.com/stoatchat/for-web/commit/1dd32704619b8d4bf88ae8921159ff3d9912ce01))

### Bug Fixes

- add missing jest-mocks package.json COPY in Dockerfile ([#994](https://github.com/stoatchat/for-web/issues/994)) ([1e595d8](https://github.com/stoatchat/for-web/commit/1e595d8b1e775e871a1f0d4c66e70c41679ddb51))
- add VITE_GIFBOX_URL to Docker build and runtime injection ([#995](https://github.com/stoatchat/for-web/issues/995)) ([039e9ca](https://github.com/stoatchat/for-web/commit/039e9ca58430d4f10e51c35dcfe98e97f22727f4))
- apply shared scrollable styles to autocomplete tooltip ([0a97cdb](https://github.com/stoatchat/for-web/commit/0a97cdbbf10d8af6eb3fc917aa003204629c61d1))
- Bypass email registration page if the server configuration has email disabled ([#760](https://github.com/stoatchat/for-web/issues/760)) ([ec8b30f](https://github.com/stoatchat/for-web/commit/ec8b30fab6523eddb9fc81085f2e013e85e4d6f5))
- Change underlined element for username click-to-copy ([#1058](https://github.com/stoatchat/for-web/issues/1058)) ([e9a60b6](https://github.com/stoatchat/for-web/commit/e9a60b603096115d8aded7f8f8c7ea5b054acd4a))
- Dark theme flashbangs ([#1020](https://github.com/stoatchat/for-web/issues/1020)) ([c6bce05](https://github.com/stoatchat/for-web/commit/c6bce055d71c88f8c44eeaed89f00b579c741d23))
- ensure mfa ticket is created before deleting server ([#876](https://github.com/stoatchat/for-web/issues/876)) ([161a205](https://github.com/stoatchat/for-web/commit/161a2059a96e8b0b0d0d33b5ae6698007b3064b0))
- hide alert if server is muted ([#849](https://github.com/stoatchat/for-web/issues/849)) ([8fc3b5e](https://github.com/stoatchat/for-web/commit/8fc3b5ef003e0b11e6a3f3f651b0591e03e603b0))
- info timestamp wrapping causing additional space below messages ([#719](https://github.com/stoatchat/for-web/issues/719)) ([d993343](https://github.com/stoatchat/for-web/commit/d99334318c0f561b92de3a926fbf702cb88294f6))
- Ko-Fi link homepage ([1273de4](https://github.com/stoatchat/for-web/commit/1273de485fe4554ba968f1c4559d751fcdd7071a))
- Ko-Fi link on Homepage ([#1082](https://github.com/stoatchat/for-web/issues/1082)) ([1273de4](https://github.com/stoatchat/for-web/commit/1273de485fe4554ba968f1c4559d751fcdd7071a))
- Limit the length of various fields ([#801](https://github.com/stoatchat/for-web/issues/801)) ([cf1e9b6](https://github.com/stoatchat/for-web/commit/cf1e9b6e7cdae2a197c6734fd538e8f88263dd0e))
- Make ProfileJoined.tsx adhere to locale ([#972](https://github.com/stoatchat/for-web/issues/972)) ([42d46f3](https://github.com/stoatchat/for-web/commit/42d46f35b87fd9b5f45b80a55e10eb2f3d48c80b))
- May fix dark theme flashbangs as reported in [#606](https://github.com/stoatchat/for-web/issues/606) ([c6bce05](https://github.com/stoatchat/for-web/commit/c6bce055d71c88f8c44eeaed89f00b579c741d23))
- Role autocomplete ([#1075](https://github.com/stoatchat/for-web/issues/1075)) ([e0362e4](https://github.com/stoatchat/for-web/commit/e0362e4ca15954aaae996bda261e5322ddbf0f55))
- Server deletion using wrong credentials ([161a205](https://github.com/stoatchat/for-web/commit/161a2059a96e8b0b0d0d33b5ae6698007b3064b0))
- unify autocomplete scrollbar styling via shared scrollable classes ([#1062](https://github.com/stoatchat/for-web/issues/1062)) ([0a97cdb](https://github.com/stoatchat/for-web/commit/0a97cdbbf10d8af6eb3fc917aa003204629c61d1))
- zoomed-in browser view hiding thumbnails ([#885](https://github.com/stoatchat/for-web/issues/885)) ([f4304f1](https://github.com/stoatchat/for-web/commit/f4304f14a54bfd55ce0a76ed20d9b52969885b5c))

## [0.3.0](https://github.com/stoatchat/for-web/compare/stoat-for-web-v0.2.1...stoat-for-web-v0.3.0) (2026-03-03)

### Features

- add button to rename categories ([#633](https://github.com/stoatchat/for-web/issues/633)) ([c3042a0](https://github.com/stoatchat/for-web/commit/c3042a094e4159705b176e4d312d9018cdcb97bb))
- add delete bot button back to ViewBot component ([#808](https://github.com/stoatchat/for-web/issues/808)) ([64fd6af](https://github.com/stoatchat/for-web/commit/64fd6af7b7e2aeea76bc564025062ce73bef93e9))
- add support for all possible languages for codeblock syntax highlighting ([#796](https://github.com/stoatchat/for-web/issues/796)) ([fd373b2](https://github.com/stoatchat/for-web/commit/fd373b219beb149c9df776adbaff79180733d172))
- Adds a Docker Build for the Web Client ([#697](https://github.com/stoatchat/for-web/issues/697)) ([6c5970f](https://github.com/stoatchat/for-web/commit/6c5970f9865b3bfb5cdbcfceb99676f1a40cc3b8))
- Enable video with an env var ([#847](https://github.com/stoatchat/for-web/issues/847)) ([928e898](https://github.com/stoatchat/for-web/commit/928e898bc16446dcbe50f720541fd5983fc80d91))
- make gifbox URL configurable via VITE_GIFBOX_URL env var ([#695](https://github.com/stoatchat/for-web/issues/695)) ([eeca7c9](https://github.com/stoatchat/for-web/commit/eeca7c903d3152a4dc176f652e52d89ce9763e36))
- start Stoat in tray on startup ([#802](https://github.com/stoatchat/for-web/issues/802)) ([cd1497b](https://github.com/stoatchat/for-web/commit/cd1497b76d8221d55cf57fd04845f940477913a5))

### Bug Fixes

- Docker Build for AMD64 ([#838](https://github.com/stoatchat/for-web/issues/838)) ([addb6b7](https://github.com/stoatchat/for-web/commit/addb6b7c84bf3852691f3311470e714bbe9b5522))
- give message box a maximum height ([#762](https://github.com/stoatchat/for-web/issues/762)) ([f015b12](https://github.com/stoatchat/for-web/commit/f015b12d4a8cb0b2414a137ae874d9c45f4e7ebf))
- hidden drop down when in dialog ([#819](https://github.com/stoatchat/for-web/issues/819)) ([af84fe1](https://github.com/stoatchat/for-web/commit/af84fe175450e61fc0ef60a81808a0a7813074cf))
- ignore deleted role IDs ([#777](https://github.com/stoatchat/for-web/issues/777)) ([57e9ff5](https://github.com/stoatchat/for-web/commit/57e9ff5fa16a863021d6a44d0a538b970cc3b93a))
- incorrect i18n strings causing client lockup ([d07af16](https://github.com/stoatchat/for-web/commit/d07af166e4ff0a67afe1b52b9a39828cb7193580))
- incorrect language format locking up app when blocked user types in chat ([#948](https://github.com/stoatchat/for-web/issues/948)) ([d07af16](https://github.com/stoatchat/for-web/commit/d07af166e4ff0a67afe1b52b9a39828cb7193580))
- Preserve message ID in anchor links ([#714](https://github.com/stoatchat/for-web/issues/714)) ([4ad6990](https://github.com/stoatchat/for-web/commit/4ad69901e7cfca355d08c042ef52960fe5fe6cd1))
- remove version date because it is not being updated ([#749](https://github.com/stoatchat/for-web/issues/749)) ([eb9667d](https://github.com/stoatchat/for-web/commit/eb9667dfa1d4db4edc5e3c4f4b3d33a620f5c901))
- Updated README.md to include connecting to official backend ([#751](https://github.com/stoatchat/for-web/issues/751)) ([b7d120c](https://github.com/stoatchat/for-web/commit/b7d120c0978e26924aa628ef9c594c4844556086))
- use correct start path for PWA ([#718](https://github.com/stoatchat/for-web/issues/718)) ([a113e21](https://github.com/stoatchat/for-web/commit/a113e2171224aa1938cd2b37793c43aa10397842))

## [0.2.1](https://github.com/stoatchat/for-web/compare/stoat-for-web-v0.2.0...stoat-for-web-v0.2.1) (2026-02-13)

### Bug Fixes

- hot fix stoat dev server, more explicit errors (for tom 💜) ([#713](https://github.com/stoatchat/for-web/issues/713)) ([213707a](https://github.com/stoatchat/for-web/commit/213707a1f91a911c26956b97dc31cee90bb18b09))
- prioritize masquerade name on displayed username ([#706](https://github.com/stoatchat/for-web/issues/706)) ([8fea866](https://github.com/stoatchat/for-web/commit/8fea866f585ee46d69625504280a13856fd0d7da))

## [0.2.0](https://github.com/stoatchat/for-web/compare/stoat-for-web-v0.1.0...stoat-for-web-v0.2.0) (2026-02-12)

### Features

- create invite button in invite management tab ([#596](https://github.com/stoatchat/for-web/issues/596)) ([0e93bf8](https://github.com/stoatchat/for-web/commit/0e93bf85b2159e63d1b28bc5c15997ee2bcca9fd))
- new stable message list view ([#580](https://github.com/stoatchat/for-web/issues/580)) ([f9cda02](https://github.com/stoatchat/for-web/commit/f9cda02c280a6094a8fd889566c10d1536c6d714))
- save 'next path' if login is required to app ([#611](https://github.com/stoatchat/for-web/issues/611)) ([37e6dd9](https://github.com/stoatchat/for-web/commit/37e6dd965ff78b38abd4c721424d7121303e8cbe))
- stoat branding! ([#688](https://github.com/stoatchat/for-web/issues/688)) ([b3852b9](https://github.com/stoatchat/for-web/commit/b3852b9db72a278f7a9512d87d9295c3e1efe6f8))

### Bug Fixes

- aggressively cull members list (workaround) ([#685](https://github.com/stoatchat/for-web/issues/685)) ([cfbeb7c](https://github.com/stoatchat/for-web/commit/cfbeb7ce4c94f7799168f17aea48bf667f254903))
- always darken background behind invite modal ([#612](https://github.com/stoatchat/for-web/issues/612)) ([8229f1e](https://github.com/stoatchat/for-web/commit/8229f1e80ed2f602fafa4b7cc4acd2e5de4b08a7))
- call removeFriend() on "Cancel friend request" button click ([#623](https://github.com/stoatchat/for-web/issues/623)) ([a9fd6f6](https://github.com/stoatchat/for-web/commit/a9fd6f627efeecb829bd76d235f1529827a7f73b))
- checkboxes doubble toggle, autostart and made toggle logic reusable ([#666](https://github.com/stoatchat/for-web/issues/666)) ([5feb3b0](https://github.com/stoatchat/for-web/commit/5feb3b07a6af47fbc6bcb29539d9d74ef31704ec))
- do not run lingui on release please branches ([#692](https://github.com/stoatchat/for-web/issues/692)) ([9a5ecba](https://github.com/stoatchat/for-web/commit/9a5ecba9236310f2b25bd5dbad0a37c151fdc812))
- don't show legacy redirect on desktop ([#613](https://github.com/stoatchat/for-web/issues/613)) ([46b3e9a](https://github.com/stoatchat/for-web/commit/46b3e9a4ca72bf52debcc925927bd0092b8ca919))
- email field autocomplete not working for some browsers ([#671](https://github.com/stoatchat/for-web/issues/671)) ([f9684e2](https://github.com/stoatchat/for-web/commit/f9684e2d083d1988bf7cb23a0df5552f0c9fffe4))
- prioritize displayname over username on messages ([#595](https://github.com/stoatchat/for-web/issues/595)) ([9ffc252](https://github.com/stoatchat/for-web/commit/9ffc25250f4ec530459bcf21e93a8fbe33b38093))
- reacting to messages when pack is set ([#645](https://github.com/stoatchat/for-web/issues/645)) ([d368a5f](https://github.com/stoatchat/for-web/commit/d368a5f5b85f568eba014cd6397bcda54e4b8f7a))
- use old-admin subdomain instead of legacy-admin ([#637](https://github.com/stoatchat/for-web/issues/637)) ([bfe96e9](https://github.com/stoatchat/for-web/commit/bfe96e9c8be4461db6441899fda6b3bff310be3d))

## [0.1.0](https://github.com/stoatchat/for-web/compare/stoat-for-web-v0.0.14...stoat-for-web-v0.1.0) (2026-01-21)

### Features

- add custom accent picker for appearance ([#535](https://github.com/stoatchat/for-web/issues/535)) ([72ef98b](https://github.com/stoatchat/for-web/commit/72ef98b51f66f2d96f41c8dd52616bd675631062))
- add system message channel config options ([#564](https://github.com/stoatchat/for-web/issues/564)) ([c807475](https://github.com/stoatchat/for-web/commit/c807475a614b3442953d9daabc03be628f84c01b))
- animate profile picture on hover ([#553](https://github.com/stoatchat/for-web/issues/553)) ([8427333](https://github.com/stoatchat/for-web/commit/8427333f54ec7f342b5e4d5e796e06f23dc49de5))

### Bug Fixes

- allow pinning messages in directmessages ([#583](https://github.com/stoatchat/for-web/issues/583)) ([3388af3](https://github.com/stoatchat/for-web/commit/3388af30c3b591f959544666db8efd48fdcaa0d8))
- check m3Variant in theme clean function ([#571](https://github.com/stoatchat/for-web/issues/571)) ([493ebef](https://github.com/stoatchat/for-web/commit/493ebefa0752a683cbe09072719320ccca8c56fb))
- codemirror bounding box not taking full composer height ([#550](https://github.com/stoatchat/for-web/issues/550)) ([96ceca1](https://github.com/stoatchat/for-web/commit/96ceca1d1b1a77b08afb538b276d7e6eda819de7))
- hide server settings cog and hide settings action in ServerInfo modal ([#542](https://github.com/stoatchat/for-web/issues/542)) ([2f7142f](https://github.com/stoatchat/for-web/commit/2f7142fdc126ee5f0a3bb450d490dc4f5b24f8b8))
- make reset token button functional ([#568](https://github.com/stoatchat/for-web/issues/568)) ([08af789](https://github.com/stoatchat/for-web/commit/08af789658c6dbd91e2d595a2140b877b99b931a))
- mention context menu option not appearing ([#567](https://github.com/stoatchat/for-web/issues/567)) ([81160f4](https://github.com/stoatchat/for-web/commit/81160f459de0fe8b685d2e5dddf3ae96e1ab7af1))
- properly use emoji preference on textEditor ([#540](https://github.com/stoatchat/for-web/issues/540)) ([f0dad75](https://github.com/stoatchat/for-web/commit/f0dad75d30ee04cdb1b218e15f1c3804b53d9611))
- Report Content Message overflows with embeds. ([#538](https://github.com/stoatchat/for-web/issues/538)) ([92358b3](https://github.com/stoatchat/for-web/commit/92358b3b2e2766e24429936f2bc1ec7965e9bf97))
- Safari avatars not loading ([#551](https://github.com/stoatchat/for-web/issues/551)) ([e5400a0](https://github.com/stoatchat/for-web/commit/e5400a007b9edafe9f981ac0aba23b49461b46ca))
- use ch unit instead of px to avoid wrapping ([#560](https://github.com/stoatchat/for-web/issues/560)) ([5edaf86](https://github.com/stoatchat/for-web/commit/5edaf86ee36c5d9d415eb5f2427a24d2549d71be))

## [0.0.14](https://github.com/stoatchat/for-web/compare/stoat-for-web-v0.0.13...stoat-for-web-v0.0.14) (2025-11-19)

### Bug Fixes

- don't try to render age gate if channel is missing entirely ([#525](https://github.com/stoatchat/for-web/issues/525)) ([a12d9c1](https://github.com/stoatchat/for-web/commit/a12d9c1799278343cedad487bf0e006013bc5658))
- hardware acceleration config button ([#524](https://github.com/stoatchat/for-web/issues/524)) ([ed90f66](https://github.com/stoatchat/for-web/commit/ed90f664cadc6b11d31521e2d5e9bf1fe081a511))
- links in settings, spellchecking, bot creation, U.S. dayjs locale, confirm msg delete by enter ([#521](https://github.com/stoatchat/for-web/issues/521)) ([5ac1409](https://github.com/stoatchat/for-web/commit/5ac140985602b578ddddcf38d10493d9a15dc42a))
- prevent duplicate link warning modals ([#516](https://github.com/stoatchat/for-web/issues/516)) ([1f39479](https://github.com/stoatchat/for-web/commit/1f394793ef2499eaf2700336b408791104b856e9))
- reset profile bio from latest data ([#515](https://github.com/stoatchat/for-web/issues/515)) ([7f0d46e](https://github.com/stoatchat/for-web/commit/7f0d46e8dc71d2824ba9262f1b6aec946ae90506))
- sliders in appearance not rendering ([#518](https://github.com/stoatchat/for-web/issues/518)) ([f6a0377](https://github.com/stoatchat/for-web/commit/f6a0377227519428ef560e82a45e3d69265d4db1))
- truncate UserMenu status text ([#517](https://github.com/stoatchat/for-web/issues/517)) ([1332562](https://github.com/stoatchat/for-web/commit/133256223ccf6c8826ef63b6b234a1d7319a4fa3))
