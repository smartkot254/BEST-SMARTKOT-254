/**
 * Middleware to rewrite HLS manifest files to include auth credentials
 * This ensures segment requests from native Safari HLS carry authentication
 */

const express = require('express');
const path = require('path');
const fs = require('fs').promises;

function createManifestRewriter(staticPath) {
  return async (req, res, next) => {
    // Only process .m3u8 manifest files
    if (!req.path.endsWith('.m3u8')) {
      return next();
    }
    
    try {
      // Build full file path (normalize req.path to remove leading slash)
      const relativePath = req.path.replace(/^\//, '');
      const filePath = path.join(staticPath, relativePath);
      
      // Check if file exists
      try {
        await fs.access(filePath);
      } catch {
        // File doesn't exist, let static middleware handle 404
        return next();
      }
      
      // Read manifest content
      let content = await fs.readFile(filePath, 'utf-8');
      
      // Extract auth credentials from request
      const authToken = req.query.token || req.headers['authorization']?.replace('Bearer ', '');
      const authApiKey = req.query.apiKey || req.headers['x-api-key'];
      
      // Build auth suffix
      const authSuffix = authToken ? `?token=${authToken}` : 
                        (authApiKey ? `?apiKey=${authApiKey}` : '');
      
      // Only rewrite if we have auth credentials
      if (authSuffix) {
        // Rewrite relative segment URLs to include auth
        // Matches .ts segments and nested .m3u8 manifests
        content = content.replace(/^(?!#|http|\/)([\w\-_\.]+\.ts[^\s]*)/gm, `$1${authSuffix}`);
        content = content.replace(/^(?!#|http|\/)([\w\-_\.]+\.m3u8[^\s]*)/gm, `$1${authSuffix}`);
        
        console.log(`[Manifest Rewriter] Rewrote ${req.path} with auth credentials`);
      }
      
      // Send rewritten content
      res.setHeader('Content-Type', 'application/vnd.apple.mpegurl');
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      res.send(content);
      
    } catch (error) {
      console.error(`[Manifest Rewriter] Error processing ${req.path}:`, error);
      next(error);
    }
  };
}

module.exports = {
  createManifestRewriter
};
