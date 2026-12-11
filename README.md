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

Supported commands mirror `laminate-core`: `health`, `project_info`,
`netlist_export`, `pcb_netlist_export`, `netlist_diff`, `thermal_input`,
`thermal_profile`, `cad_export`, `verify_thermal`. Unknown commands and unsafe
parameter keys are rejected before any transport call.

```sh
npm install
npm test
```

Dual licensed under MIT OR Apache-2.0.
