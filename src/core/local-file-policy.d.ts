/** Local file access policy for Feishu tools. */
import type { FeishuConfig } from './types';
export declare function getLocalFileRoots(config?: FeishuConfig): readonly string[];
/** Resolve a path and reject it unless its real target is inside an allowed root. */
export declare function resolveAllowedLocalFilePath(filePath: string, config?: FeishuConfig): Promise<string>;
