# Changelog

## [2.31.0](https://github.com/exa-labs/exa-js/compare/v2.30.0...v2.31.0) (2026-12-18)


### Features

* add `getContents` tool guidance for unreadable URLs ([214d410](https://github.com/exa-labs/exa-js/commit/214d4109f82cf288ef7f240efb449cde233e8c83))
* add Agent browser access with the `browse` option and browse costs ([214d410](https://github.com/exa-labs/exa-js/commit/214d4109f82cf288ef7f240efb449cde233e8c83))
* add URL monitors and typed URL monitor run results ([214d410](https://github.com/exa-labs/exa-js/commit/214d4109f82cf288ef7f240efb449cde233e8c83))


### Bug Fixes

* fix Zod summary schemas to encode nullable and primitive unions as `anyOf` ([214d410](https://github.com/exa-labs/exa-js/commit/214d4109f82cf288ef7f240efb449cde233e8c83))

## [2.30.0](https://github.com/exa-labs/exa-js/compare/v2.29.0...v2.30.0) (2026-12-02)


### Features

* add `CostDollarsSearch`, deprecate `CostDollarsSeearch`, and document 30-minute import timeout ([62bd976](https://github.com/exa-labs/exa-js/commit/62bd97670a0c283a1b8cc9f30f41d00cdec0cb3c))
* add typed search `decisions` and retain existing headers when overrides are undefined ([62bd976](https://github.com/exa-labs/exa-js/commit/62bd97670a0c283a1b8cc9f30f41d00cdec0cb3c))


### Bug Fixes

* fix request URLs to omit empty query strings ([62bd976](https://github.com/exa-labs/exa-js/commit/62bd97670a0c283a1b8cc9f30f41d00cdec0cb3c))
* fix Websets CSV imports to use the client's configured `fetch` option ([62bd976](https://github.com/exa-labs/exa-js/commit/62bd97670a0c283a1b8cc9f30f41d00cdec0cb3c))

## [2.29.0](https://github.com/exa-labs/exa-js/compare/v2.28.0...v2.29.0) (2026-11-18)


### Features

* add `baseURL` and `EXA_BASE_URL` configuration for `Exa` clients ([01a4a8a](https://github.com/exa-labs/exa-js/commit/01a4a8acc2f62851ff894e10c10975b1bdffeefd))
* add `ExaError.tag` for machine-readable API error tags ([01a4a8a](https://github.com/exa-labs/exa-js/commit/01a4a8acc2f62851ff894e10c10975b1bdffeefd))
* add webset search `costDollars` details ([01a4a8a](https://github.com/exa-labs/exa-js/commit/01a4a8acc2f62851ff894e10c10975b1bdffeefd))


### Bug Fixes

* fix `cursor` pagination for agent runs, monitors, and websets lists ([01a4a8a](https://github.com/exa-labs/exa-js/commit/01a4a8acc2f62851ff894e10c10975b1bdffeefd))
* fix `Exa` API key resolution with `ApiKeySource` and custom `fetch` ([01a4a8a](https://github.com/exa-labs/exa-js/commit/01a4a8acc2f62851ff894e10c10975b1bdffeefd))
* fix `streamSearch` and `streamAnswer` to reject on API error events ([01a4a8a](https://github.com/exa-labs/exa-js/commit/01a4a8acc2f62851ff894e10c10975b1bdffeefd))
* fix `streamSearch` errors to retain API `tag` and `requestId` ([01a4a8a](https://github.com/exa-labs/exa-js/commit/01a4a8acc2f62851ff894e10c10975b1bdffeefd))
* fix tool helpers to accept `RunnableTool` values without definitions ([01a4a8a](https://github.com/exa-labs/exa-js/commit/01a4a8acc2f62851ff894e10c10975b1bdffeefd))

## [2.28.0](https://github.com/exa-labs/exa-js/compare/v2.27.0...v2.28.0) (2026-11-06)


### Features

* add flexible object output schemas with readonly fields and custom keywords ([2c2caa4](https://github.com/exa-labs/exa-js/commit/2c2caa491971bacdcf7e934a9fb7975ee23403cc))
* add typed known and extensible content fetch statuses and sources ([2c2caa4](https://github.com/exa-labs/exa-js/commit/2c2caa491971bacdcf7e934a9fb7975ee23403cc))
* allow scalar and array JSON values in `SearchMonitorRunOutput.content` ([53d3539](https://github.com/exa-labs/exa-js/commit/53d3539006c0fad341e42c821b6d36ff144c4eb9))


### Bug Fixes

* add Node type definitions to the TypeScript configuration ([daeda88](https://github.com/exa-labs/exa-js/commit/daeda883ebcfc31950fb66d3cd65cb6a02c74548))
* allow patched zod 4 and update vulnerable dependencies ([#260](https://github.com/exa-labs/exa-js/issues/260)) ([eff6032](https://github.com/exa-labs/exa-js/commit/eff60325b0994007e4bedf5f34ec964cde5082ba))
* document lite search schema limitations ([9538ec4](https://github.com/exa-labs/exa-js/commit/9538ec45990b828edb585021a6c13d52f307d7c4))
* support patched zod (&gt;=4.6.6, GHSA-mrhx-c7xc-m3w5) by importing the zod/v3 API ([53d3539](https://github.com/exa-labs/exa-js/commit/53d3539006c0fad341e42c821b6d36ff144c4eb9))

## [2.27.0](https://github.com/exa-labs/exa-js/compare/v2.26.0...v2.27.0) (2026-10-31)


### Features

* add `costDollars` to final `streamAnswer` and `streamSearch` chunks ([c5df5b1](https://github.com/exa-labs/exa-js/commit/c5df5b1eeae1d03723fd9a84f1de7fdbd4a65bf2))
* allow unknown Agent and Search Monitor response enum values as strings ([c5df5b1](https://github.com/exa-labs/exa-js/commit/c5df5b1eeae1d03723fd9a84f1de7fdbd4a65bf2))
* allow unknown Agent run statuses and stop reasons as strings ([c5df5b1](https://github.com/exa-labs/exa-js/commit/c5df5b1eeae1d03723fd9a84f1de7fdbd4a65bf2))
* reject `livecrawl` combined with `maxAgeHours` in contents option types ([c5df5b1](https://github.com/exa-labs/exa-js/commit/c5df5b1eeae1d03723fd9a84f1de7fdbd4a65bf2))
* response enum types now include `(string & {})`, so exhaustive `switch` and `Record` checks need a default case ([c5df5b1](https://github.com/exa-labs/exa-js/commit/c5df5b1eeae1d03723fd9a84f1de7fdbd4a65bf2))


### Bug Fixes

* allow `CreateAgentMonitorFieldParams` to accept returned monitor field types ([c5df5b1](https://github.com/exa-labs/exa-js/commit/c5df5b1eeae1d03723fd9a84f1de7fdbd4a65bf2))
* deprecate `livecrawl` in favor of `maxAgeHours` ([c5df5b1](https://github.com/exa-labs/exa-js/commit/c5df5b1eeae1d03723fd9a84f1de7fdbd4a65bf2))
* fix `getContents` subpage types to include result fields and requested contents ([c5df5b1](https://github.com/exa-labs/exa-js/commit/c5df5b1eeae1d03723fd9a84f1de7fdbd4a65bf2))
* fix `streamSearch` to yield citations from JSON search responses without `outputSchema` ([c5df5b1](https://github.com/exa-labs/exa-js/commit/c5df5b1eeae1d03723fd9a84f1de7fdbd4a65bf2))
* resolve ESM type declarations for ESM imports ([#250](https://github.com/exa-labs/exa-js/issues/250)) ([0c830a9](https://github.com/exa-labs/exa-js/commit/0c830a982dc71846ca506b198a8ddc7633155701))

## [2.26.0](https://github.com/exa-labs/exa-js/compare/v2.25.0...v2.26.0) (2026-10-19)


### Features

* add per-request timeouts and abort support ([2b317c2](https://github.com/exa-labs/exa-js/commit/2b317c2947ae9eeae016fb68c6d17c52ee1f8c8e))
* add search warnings and client warnings reporting, the lite and pass-through search types, user location coordinates, and search notices in tools ([c2bfb88](https://github.com/exa-labs/exa-js/commit/c2bfb88afc0a6aa7536995fbd06c93d8bafae898))
* add userIdentifier to search, contents, answer and agent runs ([2b317c2](https://github.com/exa-labs/exa-js/commit/2b317c2947ae9eeae016fb68c6d17c52ee1f8c8e))
* retire the Research API ([c2bfb88](https://github.com/exa-labs/exa-js/commit/c2bfb88afc0a6aa7536995fbd06c93d8bafae898))
* take request options (signal, timeout, body, headers, query) as a trailing argument on every method ([2b317c2](https://github.com/exa-labs/exa-js/commit/2b317c2947ae9eeae016fb68c6d17c52ee1f8c8e))


### Bug Fixes

* keep an extra cursor from pinning listings to one page ([2b317c2](https://github.com/exa-labs/exa-js/commit/2b317c2947ae9eeae016fb68c6d17c52ee1f8c8e))

## [2.25.0](https://github.com/exa-labs/exa-js/compare/v2.24.0...v2.25.0) (2026-10-01)


### Features

* add raw search body overrides ([494c035](https://github.com/exa-labs/exa-js/commit/494c0357479658e4bef06ebc4b7977944ff98837))
* add raw search body overrides ([4430719](https://github.com/exa-labs/exa-js/commit/4430719181718117889247dc31bd5cd9e7ca459b))

## [2.24.0](https://github.com/exa-labs/exa-js/compare/v2.23.0...v2.24.0) (2026-09-30)


### Features

* add search objective and ask the model for it in the web_search tool ([#237](https://github.com/exa-labs/exa-js/issues/237)) ([04809a4](https://github.com/exa-labs/exa-js/commit/04809a4317e181ed9b0f9e44c96eabc4f9fd0f6c))


### Bug Fixes

* add error field to contents Status type ([#235](https://github.com/exa-labs/exa-js/issues/235)) ([fc25d1f](https://github.com/exa-labs/exa-js/commit/fc25d1fb04c1393ff447243c36d7c0b1b1e69a1d))

## [2.23.0](https://github.com/exa-labs/exa-js/compare/v2.22.2...v2.23.0) (2026-09-24)


### Features

* **agent:** add ultra effort, maxDurationSeconds, and stop ([052e8e3](https://github.com/exa-labs/exa-js/commit/052e8e325746a8c4da439de00a6f2edbf9dd8b3e))
* **agent:** add ultra effort, maxDurationSeconds, and stop ([eee07eb](https://github.com/exa-labs/exa-js/commit/eee07eb4719b2ba7c633f8ca908a4192933df664))

## [2.22.2](https://github.com/exa-labs/exa-js/compare/v2.22.1...v2.22.2) (2026-09-21)


### Bug Fixes

* **websets:** add missing enum values ([#229](https://github.com/exa-labs/exa-js/issues/229)) ([420531a](https://github.com/exa-labs/exa-js/commit/420531a273f78ad662399e417eb8deac3ca72308))

## [2.22.1](https://github.com/exa-labs/exa-js/compare/v2.22.0...v2.22.1) (2026-09-20)


### Bug Fixes

* update agent monitors to backtest API ([#227](https://github.com/exa-labs/exa-js/issues/227)) ([b5ecf0a](https://github.com/exa-labs/exa-js/commit/b5ecf0a6d5225876458b833a9f168660d7b5576f))

## [2.22.0](https://github.com/exa-labs/exa-js/compare/v2.21.0...v2.22.0) (2026-09-17)


### Features

* add snapshotAsOf option ([f9125ba](https://github.com/exa-labs/exa-js/commit/f9125babdc2cd415c6b97259ffc3bd9ee0f8d1f4))
* add snapshotAsOf option ([ca64418](https://github.com/exa-labs/exa-js/commit/ca64418e3cbe1bad7a931b6f7083ecdcce31c5ad))

## [2.21.0](https://github.com/exa-labs/exa-js/compare/v2.20.0...v2.21.0) (2026-09-03)


### Features

* add Dynamic Highlights (research preview) via betas param ([#220](https://github.com/exa-labs/exa-js/issues/220)) ([f33c4ff](https://github.com/exa-labs/exa-js/commit/f33c4fffbcdded178b4d19b5ab259147d501b3b9))

## [2.20.0](https://github.com/exa-labs/exa-js/compare/v2.19.0...v2.20.0) (2026-09-01)


### Features

* add getContents tool helpers ([21db6d1](https://github.com/exa-labs/exa-js/commit/21db6d1062307a867f7215ef2c1969444e502b8d))
* **helpers:** get_contents tool helper ([c5ceb0a](https://github.com/exa-labs/exa-js/commit/c5ceb0a4eb825cbba8b85775ef90a22b2a27664c))

## [2.19.0](https://github.com/exa-labs/exa-js/compare/v2.18.1...v2.19.0) (2026-08-27)


### Features

* **agent:** add graceful Agent run stopping ([ca872a7](https://github.com/exa-labs/exa-js/commit/ca872a782d246015d458686ebdfc1f107092229e))
* OpenAI and Anthropic Web Search tool helpers ([#207](https://github.com/exa-labs/exa-js/issues/207)) ([d3213b4](https://github.com/exa-labs/exa-js/commit/d3213b44fe6a158ea9a7e184682e4a407a99bb09))


### Bug Fixes

* **ci:** approve esbuild build scripts ([#218](https://github.com/exa-labs/exa-js/issues/218)) ([5e9d901](https://github.com/exa-labs/exa-js/commit/5e9d901c8195846f22d53432e2596f8019ef3345))

## [2.18.1](https://github.com/exa-labs/exa-js/compare/v2.18.0...v2.18.1) (2026-08-14)


### Bug Fixes

* **agent:** treat monitor field type as the cell value type ([3c25ba9](https://github.com/exa-labs/exa-js/commit/3c25ba9615b2f9e970a13374d0366425b72c399b))

## [2.18.0](https://github.com/exa-labs/exa-js/compare/v2.17.0...v2.18.0) (2026-08-13)


### Features

* add Agent Monitors API support (exa.agent.monitors) ([#205](https://github.com/exa-labs/exa-js/issues/205)) ([9235e02](https://github.com/exa-labs/exa-js/commit/9235e0271253cc1ec38f71f9fe55bf49894e47c1))

## [2.17.0](https://github.com/exa-labs/exa-js/compare/v2.16.3...v2.17.0) (2026-08-06)


### Features

* **agent:** add max effort and budgets ([caeda73](https://github.com/exa-labs/exa-js/commit/caeda7384ed5fb220b12586384ee35169a7cb4ec))
* **agent:** add max effort and budgets ([e6c0b7f](https://github.com/exa-labs/exa-js/commit/e6c0b7f7a25fc48454d498cda55041b488bf8cdb))

## [2.16.3](https://github.com/exa-labs/exa-js/compare/v2.16.2...v2.16.3) (2026-07-27)


### Bug Fixes

* pin publish workflow to npm@11 ([a9cc5b6](https://github.com/exa-labs/exa-js/commit/a9cc5b6deee0f35148169da4f98462553b76eb09))
* pin publish workflow to npm@11 ([ecd219b](https://github.com/exa-labs/exa-js/commit/ecd219b0d956276ab1646c06c5b0d842a4c99fc0))

## [2.16.2](https://github.com/exa-labs/exa-js/compare/v2.16.1...v2.16.2) (2026-07-27)


### Bug Fixes

* update Category values ([acef60a](https://github.com/exa-labs/exa-js/commit/acef60a44197f7f66ab85b45e779c96b950c8d52))
* update Category values ([08e3527](https://github.com/exa-labs/exa-js/commit/08e35274bb6b584d1bd85257551867a47b00c2e1))

## [2.16.1](https://github.com/exa-labs/exa-js/compare/v2.16.0...v2.16.1) (2026-07-08)


### Bug Fixes

* mark startCrawlDate and endCrawlDate as deprecated ([#192](https://github.com/exa-labs/exa-js/issues/192)) ([a53366c](https://github.com/exa-labs/exa-js/commit/a53366cf29b9310b256deeda8db3a82a9b3f8cdd))

## [2.16.0](https://github.com/exa-labs/exa-js/compare/v2.15.1...v2.16.0) (2026-07-01)


### Features

* **agent:** add create and wait helper ([b8bc069](https://github.com/exa-labs/exa-js/commit/b8bc069927e8267a2ddf18d4c5ad2fd93255c2ec))
* **agent:** add createAndWait helper ([fc317ab](https://github.com/exa-labs/exa-js/commit/fc317ab4799dbace137d83d798c0013aa4c360e2))


### Bug Fixes

* **agent:** use two minute create and wait timeout ([b60a920](https://github.com/exa-labs/exa-js/commit/b60a9206697445548d98f593b9ca59b76d5c2e6e))
* rename provider to similarweb ([e3193d4](https://github.com/exa-labs/exa-js/commit/e3193d4a4324b8f53f552659994f98aef0dbd1e5))

## [2.15.1](https://github.com/exa-labs/exa-js/compare/v2.15.0...v2.15.1) (2026-06-30)


### Bug Fixes

* **agent:** preserve typed Agent run fields with outputSchema ([8bc13da](https://github.com/exa-labs/exa-js/commit/8bc13daed7df5aaa1a5c84ccd682e0df946008c1))

## [2.15.0](https://github.com/exa-labs/exa-js/compare/v2.14.0...v2.15.0) (2026-06-24)


### Features

* **agent:** add Exa Connect dataSources support ([e01e44a](https://github.com/exa-labs/exa-js/commit/e01e44a7aa399523105b7027416c08693179493d))
* **agent:** add Exa Connect dataSources support ([0738df4](https://github.com/exa-labs/exa-js/commit/0738df406742e440830a577b7613b5a1d00f7692))
* **agent:** widen AgentDataSourceProvider to accept arbitrary strings ([57e4dd1](https://github.com/exa-labs/exa-js/commit/57e4dd1cdebb101ffd051a30dad40baae73295aa))

## [2.14.0](https://github.com/exa-labs/exa-js/compare/v2.13.1...v2.14.0) (2026-06-16)


### Features

* add Entity types for company/people search results ([e00b4bd](https://github.com/exa-labs/exa-js/commit/e00b4bd6f797494b566b6d9241e17ecf8e7a1376))
* add imports and exports ([af0d843](https://github.com/exa-labs/exa-js/commit/af0d843de80f516e4bbf5fe49ae0fb348d1ffc0c))
* add maxAgeHours parameter to ContentsOptions ([05545c8](https://github.com/exa-labs/exa-js/commit/05545c89ee24124c885628abc3892462b77892b8))
* add maxCharacters highlights param, deprecate legacy params ([d6cd8d4](https://github.com/exa-labs/exa-js/commit/d6cd8d4b704a64592cdd2689e5d92405fd244e3d))
* add maxCharacters param for highlights, deprecate legacy params ([19215bb](https://github.com/exa-labs/exa-js/commit/19215bb18d18dbdb8f405bfb492bf9d7d1149148))
* add OpenAI wrapper (wrap method) for RAG integration ([99bd724](https://github.com/exa-labs/exa-js/commit/99bd72442cc8cb7a0df39b3773e86abc4ec5a7fc))
* add text content filtering options (verbosity, includeSections, excludeSections) ([cbdc9e8](https://github.com/exa-labs/exa-js/commit/cbdc9e83e912fa8bfb9bbe82612053118a7204d2))
* add web traffic to companies ([81de983](https://github.com/exa-labs/exa-js/commit/81de98345a05fdcc729c8d50d9b05c1b7efa541f))
* add webset streams clients ([#56](https://github.com/exa-labs/exa-js/issues/56)) ([533d4da](https://github.com/exa-labs/exa-js/commit/533d4da3aaed4e252882939b416f7220268ce35b))
* **agent:** remove beta header requirement ([d446ad8](https://github.com/exa-labs/exa-js/commit/d446ad818f944f103c9d8b0b54647a8fed671d2b))
* **agent:** remove beta header requirement ([04201f1](https://github.com/exa-labs/exa-js/commit/04201f157f870e75992722426c25c48d1156538e))
* bump 2.0.1 version ([2c3c74f](https://github.com/exa-labs/exa-js/commit/2c3c74f2db9fc43138a75a733ff79d7f69387852))
* deprecate context parameter in favor of highlights/text ([#137](https://github.com/exa-labs/exa-js/issues/137)) ([25c0e9e](https://github.com/exa-labs/exa-js/commit/25c0e9edcb3309c6cf9ffd972cbe240e540d880a))
* **exa-js:** add deep output schema modes and bump patch version ([e44f897](https://github.com/exa-labs/exa-js/commit/e44f897b534d9528aeed117b3f92d0546260cf6b))
* **exa-js:** add deep search effort and structured output params ([5744d80](https://github.com/exa-labs/exa-js/commit/5744d805302c134fd6ade8d4a97b662c9374ed5d))
* **exa-js:** add highlights feature back to SDK ([d97ee2c](https://github.com/exa-labs/exa-js/commit/d97ee2c8a6b86eb266e3f0083a1cba3cc099d285))
* **exa-js:** add instant search type support ([8d38821](https://github.com/exa-labs/exa-js/commit/8d38821b535bd2820ed9588422d070ca15674d2e))
* **exa-js:** expose deep search systemPrompt ([280139f](https://github.com/exa-labs/exa-js/commit/280139fe8942aa227e7c0b123c09f72397081f96))
* **exa-js:** model deep output as content and citations ([6b488b2](https://github.com/exa-labs/exa-js/commit/6b488b2da215da6bdd12f4d60dc3f5a4642e6c21))
* **exa-js:** remove deep search answer option ([a3bff08](https://github.com/exa-labs/exa-js/commit/a3bff084942bb2dcca7be2fd71a035dd53dc5e83))
* **exa-js:** remove deep search citations response field ([ffd24ef](https://github.com/exa-labs/exa-js/commit/ffd24ef2480b4c97d5a604842f5d6ffcbfcea0bc))
* **exa-js:** remove github from category type ([c27ed49](https://github.com/exa-labs/exa-js/commit/c27ed49429b324f8c49fddb275cdde4f7671a081))
* **exa-js:** remove tweet category enum value ([65733b8](https://github.com/exa-labs/exa-js/commit/65733b81cedb6cd422206bcdd512a4e1b35ea761))
* **exa-js:** rename deep effort values and bump version ([7fc7383](https://github.com/exa-labs/exa-js/commit/7fc738303cf31c598e229942c02b00f7cda2057d))
* **exa-js:** return deep search structured output in output field ([b556a93](https://github.com/exa-labs/exa-js/commit/b556a930ba090f700f1ad0205fe7e56e69bf00f7))
* **exa-js:** split deep search into dedicated types ([8d17e63](https://github.com/exa-labs/exa-js/commit/8d17e63b52fc2723e5e42e39194efe5471925c39))
* **exa-js:** switch deep output to field grounding ([1d44c1d](https://github.com/exa-labs/exa-js/commit/1d44c1da72e1557fe02a1c9865dd00d4769aa478))
* handle csv data ([25d5a13](https://github.com/exa-labs/exa-js/commit/25d5a13523a34161ca75fb07bd59be9def7f1371))
* **monitors:** add base client, types, and wire up monitors on Exa class ([136e933](https://github.com/exa-labs/exa-js/commit/136e9330672121784594fe29280f6a0033de3d0c))
* **monitors:** add contents options to search monitor params ([4c4e58c](https://github.com/exa-labs/exa-js/commit/4c4e58c44fc28490be43a255552868d95aa50278))
* **monitors:** add listAll/getAll auto-pagination for monitor runs ([0b1e604](https://github.com/exa-labs/exa-js/commit/0b1e60457e9a0a486731952ed231cf4f866018d7))
* **monitors:** replace cron triggers with interval-based scheduling ([8a0f3a4](https://github.com/exa-labs/exa-js/commit/8a0f3a4e92f40f4b7ff3fa21dcf56a96236ec196))
* new version ([37d231c](https://github.com/exa-labs/exa-js/commit/37d231c8100964dde9c5c212af18625ddff0a0b1))
* **sdk:** add people category and remove linkedin profile ([b70e328](https://github.com/exa-labs/exa-js/commit/b70e3289182b976b2ecc2120fc92943ef5ba6e20))
* set user agent from package version ([673c86e](https://github.com/exa-labs/exa-js/commit/673c86eacf33d7347f602a5b39c59caab4796d04))
* set user agent from package version ([101f1b4](https://github.com/exa-labs/exa-js/commit/101f1b4c8b0e1e82cfa726fbbbbe3fa5dd24a7b7))
* update client ([cd23074](https://github.com/exa-labs/exa-js/commit/cd2307461d0d8d7c0d692de33a62e6a275e338cd))
* update with latest schema and include webhook attempts ([a404c07](https://github.com/exa-labs/exa-js/commit/a404c076aecc065a98f1be05629f8b5e91f139e3))
* use OpenAPI generated types to match schema and improve error handling ([c860a3d](https://github.com/exa-labs/exa-js/commit/c860a3d7f418587cca81bc289d07a3402af40075))
* **websets:** add dashboardUrl field to Webset type ([0601bea](https://github.com/exa-labs/exa-js/commit/0601beac334c89b18a33fb61cbe08ea86978d936))


### Bug Fixes

* add userLocation parameter to streamAnswer() method ([384f1a1](https://github.com/exa-labs/exa-js/commit/384f1a1607b7f03ae86ae009bc50b7e5f13220ca))
* add userLocation parameter to streamAnswer() method ([9e954c7](https://github.com/exa-labs/exa-js/commit/9e954c79c050e276a279e2e2fbba9a1e93c55cd6))
* **ci:** compile top-level examples via tsconfig ([973fcb4](https://github.com/exa-labs/exa-js/commit/973fcb4406930a01bdc6e903469c3c2317091a09))
* **ci:** run top-level examples without emit ([3208489](https://github.com/exa-labs/exa-js/commit/32084895bc435a542a273db44b77f594f946ee71))
* **client:** surface real HTTP error when response body is not JSON ([ad4deb0](https://github.com/exa-labs/exa-js/commit/ad4deb0db0be438098c61ef1a9c557b46135f4bc))
* example.py ([6fe960c](https://github.com/exa-labs/exa-js/commit/6fe960c72298088858bdf73330cc7d20f053390d))
* example.yml ([4f9a4cd](https://github.com/exa-labs/exa-js/commit/4f9a4cdfd94b5d5a1c0efa3d0f5ca9e8e7ddf307))
* **examples:** use local exa-js package ([e0d6d1b](https://github.com/exa-labs/exa-js/commit/e0d6d1b66d5ff9f0098ccb2e903d1f38ded3c25e))
* handle useExa=required when model skips tool call by injecting results as system message ([8994683](https://github.com/exa-labs/exa-js/commit/8994683ffca827844713f38847a8323380659140))
* implement useExa parameter logic and add error handling to maybeGetQuery ([8899354](https://github.com/exa-labs/exa-js/commit/88993543630ea2d13585efa44245de7af26631d1))
* make highlightScores optional in HighlightsResponse ([937935e](https://github.com/exa-labs/exa-js/commit/937935e719948809889665878955f1735c62d546))
* make highlightScores optional in HighlightsResponse ([75e11c4](https://github.com/exa-labs/exa-js/commit/75e11c4b3a00cafe2ee5b98ec0ccf5782cfa978c))
* **monitors:** align GroundingEntry and SearchMonitorRunFailReason with API ([641dffb](https://github.com/exa-labs/exa-js/commit/641dffb07f2a7210aae465f8d5b4d177225507eb))
* **monitors:** type SearchMonitorRunOutput.content as string | object ([51daac9](https://github.com/exa-labs/exa-js/commit/51daac900d6805f16ac772a47cb051529a26f146))
* **monitors:** type SearchMonitorRunOutput.content as string | object ([cd0cd4a](https://github.com/exa-labs/exa-js/commit/cd0cd4aea97d079812c414f48f4ffc2c2e8dcc94))
* remove console.log from wrap method ([e0add16](https://github.com/exa-labs/exa-js/commit/e0add16d1d13ee6093092b187afc821fbb932a90))
* rm lock files ([#6](https://github.com/exa-labs/exa-js/issues/6)) ([054c16a](https://github.com/exa-labs/exa-js/commit/054c16a5fbdd095d2b3cf3ccb4e99fc1d699ee64))
* symbolic link to README ([#7](https://github.com/exa-labs/exa-js/issues/7)) ([4b617f5](https://github.com/exa-labs/exa-js/commit/4b617f51eca85f9e0ee462f51f4a0919ac271f57))
* unused variable ([8a1f38d](https://github.com/exa-labs/exa-js/commit/8a1f38dde725e3492ac6fd3fa70a52012932d3c9))
* update example compiling ([3d3f00c](https://github.com/exa-labs/exa-js/commit/3d3f00c23dfe795b6e8efe67a02df99f9e1b05e2))
* update pnpm-lock.yaml to match package.json ([e4f507a](https://github.com/exa-labs/exa-js/commit/e4f507a90ecdc1c3629d8f5e01a3f13171d699e0))
* use type-only import for OpenAI to fix CI compilation ([1d5574c](https://github.com/exa-labs/exa-js/commit/1d5574c0d2819441a517f3578474ff692a69996d))


### Reverts

* remove builder ([79f6aec](https://github.com/exa-labs/exa-js/commit/79f6aec4936c4c93ed6c9dae1b341949d3ebc83e))
