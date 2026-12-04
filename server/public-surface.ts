import type { RequestHandler } from "express";
import { publicPageDestination } from "../shared/public-routes";

export const publicSurface: RequestHandler = (req, res, next) => {
  // The app is a tool host, not a second indexed sales website. This is not an access control.
  res.setHeader("X-Robots-Tag", "noindex, follow");
  if (req.method !== "GET" && req.method !== "HEAD") return next();
  const queryStart = req.originalUrl.indexOf("?");
  const search = queryStart < 0 ? "" : req.originalUrl.slice(queryStart);
  const destination = publicPageDestination(req.path, search);
  if (!destination) return next();
  // Temporary redirects keep the first reviewed release reversible.
  res.setHeader("Cache-Control", "no-store");
  res.redirect(302, destination);
};
