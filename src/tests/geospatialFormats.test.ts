import { describe, expect, it, vi } from "vitest";
import { GET as kml } from "@/app/api/export/kml/route";
import { GET as shapefile } from "@/app/api/export/shapefile/route";
import { parseUNHabitatInput } from "@/lib/unhabitatImporter";

vi.mock("@/lib/exportFilters", () => ({
  getFilteredSettlements: async () => [{
    id: "demo",
    name: "Test & Example",
    city: "Example",
    country: "Example",
    geometry: JSON.stringify({ type: "Point", coordinates: [1, 2] }),
    calculatedScores: [],
  }],
}));

describe("geospatial file formats", () => {
  it("preserves coordinates and XML characters across KML export and import", async () => {
    const response = await kml(new Request("http://localhost/api/export/kml"));
    const features = await parseUNHabitatInput({ format: "kml", content: await response.text() });
    expect(features).toHaveLength(1);
    expect(features[0].geometry).toEqual({ type: "Point", coordinates: [1, 2] });
    expect(features[0].properties?.name).toBe("Test & Example");
  });

  it("returns a binary ZIP with shape data and attributes", async () => {
    const response = await shapefile(new Request("http://localhost/api/export/shapefile"));
    expect(response.headers.get("Content-Type")).toBe("application/zip");
    const bytes = Buffer.from(await response.arrayBuffer());
    expect(bytes.readUInt32LE(0)).toBe(0x04034b50);
    for (const extension of [".shp", ".shx", ".dbf", ".prj"]) {
      expect(bytes.includes(extension)).toBe(true);
    }
  });
});
