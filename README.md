# laminate-plugin-lceda

Thin LCEDA / EasyEDA Pro extension. It serializes editor context, builds
validated Laminate command envelopes and delegates execution to an injected
transport. No business logic lives here.

The plugin is transport-agnostic: the host supplies a `Transport` that bridges
to the Laminate runtime (stdio MCP, local HTTP MCP, or Node bridge). Editor
APIs are read through an injected `eda` object using the documented
`dmt_Project` / `dmt_Schematic` calls; no editor API names are assumed beyond
those, and missing APIs are rejected explicitly.

```ts
import { connect, execute, initialize, readLcedaContext } from '@laminate/plugin-lceda';

connect({ async call(envelope) { return runtime.call(envelope); } });
const capabilities = await initialize();
const context = await readLcedaContext(globalThis.eda);
const result = await execute('netlist_export', { path: context.projectId });
```

When running inside EasyEDA, `registerLaminateApi(eda)` registers
`external.laminate.initialize/execute/readContext` via
`eda.sys_ExternalApi.register`, so CLI `doc external` and bridge clients can
discover and call the plugin.

`extension.json` declares the official **Run API Gateway** extension as a
market dependency via its store UUID
`bded3619ce6a4e60a35c7f4a84739702`. Installing this package from the EasyEDA
extension store should pull that gateway in automatically; this plugin does not
reimplement the gateway. The Rust `EasyedaBridgeBackend` speaks the gateway's
loopback bridge (`GET /health`, `POST /execute`) on ports 49620-49629; set
`LAMINATE_EASYEDA_BRIDGE_PORT` to pin a specific port.

Note: EasyEDA documents `dependentExtensions` as `feature / in working`, so the
automatic-pull behavior must be verified when the package is published to the
market.

Supported commands mirror `laminate-core`: `health`, `project_info`,
`netlist_export`, `pcb_netlist_export`, `netlist_diff`, `thermal_input`,
`thermal_profile`, `cad_export`, `verify_thermal`. Unknown commands and unsafe
parameter keys are rejected before any transport call.

```sh
npm install
npm test
```

Dual licensed under MIT OR Apache-2.0.
