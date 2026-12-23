export { apiErrorSchema, slugSchema } from "./schemas/common";
export type { ApiError } from "./schemas/common";

export { healthResponseSchema } from "./schemas/health";
export type { HealthResponse } from "./schemas/health";

export { publishResponseSchema, publishStatusSchema } from "./schemas/publish";
export type { PublishResponse, PublishStatus } from "./schemas/publish";

export {
  collectionDataSchemas,
  collectionSchema,
  contentEntrySchema,
  contentListSchema,
  directUploadRequestSchema,
  directUploadResponseSchema,
  entryInputSchema,
  entryStatusSchema,
  mediaSchema,
  projectCategories,
  projectDataSchema,
  settingsDataSchema,
} from "./schemas/content";
export type {
  CollectionName,
  ContentEntry,
  DirectUploadResponse,
  EntryInput,
  EntryStatus,
  Media,
  ProjectData,
  SettingsData,
} from "./schemas/content";

export {
  defaultSectionData,
  imageExtensions,
  isSectionKey,
  pageIds,
  sectionDefinitions,
  starterPhotoKeys,
  sectionKeysForPage,
  sectionPageResponseSchema,
  sectionSchema,
  sectionWriteSchema,
  videoExtensions,
} from "./schemas/sections";
export type { Field, ItemValue, PageId, SectionData, SectionKey, SectionPageResponse } from "./schemas/sections";

export { fontChoiceSchema, googleFontSchema, googleFontsCssUrl, googleFontsResponseSchema } from "./schemas/fonts";
export type { FontChoice, GoogleFont } from "./schemas/fonts";

export { adminSectionSchema, adminSectionsResponseSchema, pageInfo } from "./schemas/sections";
export type { AdminSection } from "./schemas/sections";


export { isPageId } from "./schemas/sections";

export type { ListField, ScalarField, MediaField, TextField } from "./schemas/sections";

