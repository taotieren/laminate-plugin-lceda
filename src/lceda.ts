export interface LcedaContext {
  projectId: string;
  schematicName: string;
  pageName: string;
}

interface EdaLike {
  dmt_Project?: {
    getCurrentProjectInfo?: () => Promise<{ uuid?: unknown }>;
  };
  dmt_Schematic?: {
    getAllSchematicsInfo?: () => Promise<
      Array<{ name?: unknown; page?: Array<{ name?: unknown }> }>
    >;
  };
}

function nonEmptyString(value: unknown): string {
  return typeof value === 'string' && value.length > 0 ? value : '';
}

/// Reads editor context from an injected `eda` global. The API names follow the
/// CLI skill's documented calls; unknown objects are rejected instead of
/// assuming a live editor session.
export async function readLcedaContext(eda: unknown): Promise<LcedaContext> {
  if (typeof eda !== 'object' || eda === null) {
    throw new Error('LCEDA eda object is unavailable');
  }
  const api = eda as EdaLike;
  const getProject = api.dmt_Project?.getCurrentProjectInfo;
  const getSchematics = api.dmt_Schematic?.getAllSchematicsInfo;
  if (typeof getProject !== 'function' || typeof getSchematics !== 'function') {
    throw new Error('LCEDA document APIs are unavailable');
  }

  const project = await getProject.call(api.dmt_Project);
  const schematics = await getSchematics.call(api.dmt_Schematic);
  const schematic = Array.isArray(schematics) ? schematics[0] : undefined;
  const page = Array.isArray(schematic?.page) ? schematic.page[0] : undefined;

  return {
    projectId: nonEmptyString(project?.uuid),
    schematicName: nonEmptyString(schematic?.name),
    pageName: nonEmptyString(page?.name),
  };
}
