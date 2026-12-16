import { QueryClient } from "@tanstack/react-query";
import {
  createRouter,
  isRedirect,
  rootRouteId,
  type AnyRedirect,
} from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { routeTree } from "@/routeTree.gen";
import { Route as IndexRoute } from "@/routes/index";

// Match routes without running loaders or rendering: loaders may need a server or
// network the test run lacks, and jsdom never loads the stylesheets React waits on.
describe("App routing", () => {
  it("matches a page for / instead of falling back to not found", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    const matches = router.matchRoutes("/");

    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
  });

  it("sends / straight to Today instead of showing a landing page", async () => {
    const loader = IndexRoute.options.loader;
    expect(loader).toBeDefined();
    // A route loader is either a bare function or { handler, middleware }.
    const run = typeof loader === "function" ? loader : loader?.handler;
    expect(run).toBeTypeOf("function");

    let thrown: unknown;
    try {
      await run?.({} as never);
    } catch (error) {
      thrown = error;
    }

    expect(isRedirect(thrown)).toBe(true);
    expect((thrown as AnyRedirect).options.to).toBe("/today");
  });
});
