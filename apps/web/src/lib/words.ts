/** Words for the catalog's coded values (states, kinds, types), as messages. */
import type { ClassKind, Dimension, ExplodeDefault, FamilyStatus, NoteType, ParameterType, PartStatus, Tracking, VersionState } from '@wyatt/core/catalog';
import { m } from '$lib/i18n';

export const familyStatus = (s: FamilyStatus): string => ({ active: m.status_active, restricted: m.status_restricted, obsolete: m.status_obsolete })[s]();
export const partStatus = (s: PartStatus): string =>
	({ proposed: m.status_proposed, active: m.status_active, restricted: m.status_restricted, obsolete: m.status_obsolete })[s]();
export const versionState = (s: VersionState): string =>
	({ draft: m.version_state_draft, released: m.version_state_released, superseded: m.version_state_superseded, retired: m.version_state_retired })[s]();
export const classKind = (k: ClassKind): string => ({ part: m.class_kind_part, package: m.class_kind_package, custom: m.class_kind_custom })[k]();
export const dimension = (d: Dimension): string =>
	({ count: m.dimension_count, length: m.dimension_length, area: m.dimension_area, volume: m.dimension_volume, mass: m.dimension_mass, time: m.dimension_time })[d]();
export const tracking = (t: Tracking): string => ({ none: m.tracking_none, run: m.tracking_run, serial: m.tracking_serial })[t]();
export const paramType = (t: ParameterType): string => ({ num: m.param_type_num, enum: m.param_type_enum, str: m.param_type_str })[t]();
export const noteType = (t: NoteType): string => ({ step: m.note_type_step, fig: m.note_type_fig, qc: m.note_type_qc })[t]();
export const explodeDefault = (e: ExplodeDefault): string =>
	({ none: m.explode_none, to_part: m.explode_to_part, one_level: m.explode_one_level, full: m.explode_full })[e]();

export const FAMILY_STATUSES: FamilyStatus[] = ['active', 'restricted', 'obsolete'];
export const PART_STATUSES: PartStatus[] = ['proposed', 'active', 'restricted', 'obsolete'];
export const CLASS_KINDS: ClassKind[] = ['part', 'package', 'custom'];
export const DIMENSIONS: Dimension[] = ['count', 'length', 'area', 'volume', 'mass', 'time'];
export const TRACKINGS: Tracking[] = ['none', 'run', 'serial'];
