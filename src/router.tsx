import {
  createRootRoute,
  createRoute,
  createRouter,
} from "@tanstack/react-router";
import { QueryClient } from "@tanstack/react-query";
import { RootShell } from "./routes/__root";
import { WorkbenchPage } from "./routes/index";
import { RetentionPage } from "./routes/retention";

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 10_000,
      retry: 1,
    },
  },
});

const rootRoute = createRootRoute({
  component: RootShell,
});

const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  component: WorkbenchPage,
});

const retentionRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/retention",
  component: RetentionPage,
});

const routeTree = rootRoute.addChildren([indexRoute, retentionRoute]);

export const router = createRouter({
  routeTree,
  context: { queryClient },
});

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}
