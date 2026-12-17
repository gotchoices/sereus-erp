import type { SAppConfig } from '@serfab/cadre-core';
import { CATALOG_SCHEMA } from '../generated/schemas.js';

export { CATALOG_SCHEMA };

/** The catalog strand's sApp. Unsigned for now (see docs/sereus-requirements.md §2). */
export const CATALOG_SAPP_ID = 'org.wyatterp.catalog';
export const CATALOG_SAPP_VERSION = '0.2.0';
/**
 * Raised by one with every change to the catalog schema (Sereus `SAppConfig.schemaVersion`). A
 * strand refuses a machine whose number is lower than the highest any machine has applied, so a
 * machine left on an older release stops instead of dropping what a newer schema added.
 * 1 was 0.1.0; 2 added About and Machine (0.2.0).
 */
export const CATALOG_SCHEMA_VERSION = 2;

export function catalogSAppConfig(): SAppConfig {
  return {
    id: CATALOG_SAPP_ID,
    version: CATALOG_SAPP_VERSION,
    schemaVersion: CATALOG_SCHEMA_VERSION,
    schema: CATALOG_SCHEMA,
    signature: '',
    latencyHint: 'interactive',
  } as SAppConfig;
}
