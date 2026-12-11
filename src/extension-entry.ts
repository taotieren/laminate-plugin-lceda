import { initialize, execute, registerLaminateApi } from './index.js';

export function onActivate(eda: unknown): void {
  registerLaminateApi(eda);
}

export { initialize, execute };

export default { onActivate };
