"use strict";
/**
 * Copyright (c) 2026 ByteDance Ltd. and/or its affiliates
 * SPDX-License-Identifier: MIT
 *
 * Local file access policy for Feishu tools.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.getLocalFileRoots = getLocalFileRoots;
exports.resolveAllowedLocalFilePath = resolveAllowedLocalFilePath;
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");

function getLocalFileRoots(config) {
    return config?.localFileRoots ?? [os.tmpdir()];
}

async function canonicalizeWithMissingTail(candidate) {
    let current = path.resolve(candidate);
    const tail = [];
    while (true) {
        try {
            const real = await fs.realpath(current);
            return path.resolve(real, ...tail.reverse());
        }
        catch (err) {
            if (err?.code !== "ENOENT" && err?.code !== "ENOTDIR")
                throw err;
            const parent = path.dirname(current);
            if (parent === current)
                throw err;
            tail.push(path.basename(current));
            current = parent;
        }
    }
}

function isWithinRoot(candidate, root) {
    const relative = path.relative(root, candidate);
    return relative === "" || (!relative.startsWith(`..${path.sep}`) && relative !== ".." && !path.isAbsolute(relative));
}

async function resolveAllowedLocalFilePath(filePath, config) {
    if (typeof filePath !== "string" || filePath.trim() === "")
        throw new Error("[feishu-file] A non-empty local file path is required.");
    const roots = getLocalFileRoots(config);
    if (!Array.isArray(roots) || roots.length === 0)
        throw new Error("[feishu-file] Local file access is disabled: localFileRoots is empty.");

    const candidate = await canonicalizeWithMissingTail(filePath);
    for (const root of roots) {
        if (typeof root !== "string" || root.trim() === "")
            continue;
        const resolvedRoot = await canonicalizeWithMissingTail(root);
        if (isWithinRoot(candidate, resolvedRoot))
            return candidate;
    }
    throw new Error("[feishu-file] Local file access denied: path is outside configured localFileRoots.");
}
