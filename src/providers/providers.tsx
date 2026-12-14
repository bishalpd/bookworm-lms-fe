"use client";
import { App, ConfigProvider } from "antd";
import { antTheme } from "@/theme/tokens";
import { QueryProvider } from "./QueryProvider";
import { StoreProvider } from "./StoreProvider";
export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <StoreProvider>
      <QueryProvider>
        <ConfigProvider theme={antTheme}>
          <App>{children}</App>
        </ConfigProvider>
      </QueryProvider>
    </StoreProvider>
  );
}
