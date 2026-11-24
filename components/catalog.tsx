"use client";

import { createContext, useContext, type ReactNode } from "react";
import { DEFAULT_CATALOG, type Catalog } from "@/lib/catalog";

// catalog (ทักษะ แนวทางรายปี แผนที่ของสาย) สำหรับ client component ของหน้าหลังล็อกอิน
// app/(app)/layout.tsx อ่านด้วย getCatalog() แล้วส่งลงมาที่นี่
const CatalogContext = createContext<Catalog>(DEFAULT_CATALOG);

export function CatalogProvider({
  catalog,
  children,
}: {
  catalog: Catalog;
  children: ReactNode;
}) {
  return (
    <CatalogContext.Provider value={catalog}>
      {children}
    </CatalogContext.Provider>
  );
}
export const useCatalog = () => useContext(CatalogContext);
