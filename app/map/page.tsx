import type { Metadata } from "next";
import { MapView } from "@/components/map/MapView";
import { ScrollLinked } from "@/components/ui/ScrollLinked";

export const metadata: Metadata = {
  title: "Peta Lokasi",
};

export default function MapPage() {
  return (
    <>
      <div className="border-b-2 border-line bg-cobalt-soft">
        <div className="mx-auto max-w-6xl px-4 py-5 sm:px-6 sm:py-7">
          <ScrollLinked
            y={[0, 24]}
            scale={[1, 0.97]}
            range="exit"
            originClassName="origin-top-left"
          >
            <div className="flex flex-col gap-2 lg:flex-row lg:items-end lg:justify-between lg:gap-10">
              <h1 className="fade-up text-4xl sm:text-5xl lg:shrink-0 lg:text-7xl">Peta Eco Waste Corner</h1>
              <p className="fade-up max-w-md text-base sm:text-lg" style={{ ["--delay" as string]: "120ms" }}>
                Cari titiknya lewat foto, lalu pindai QR yang tertempel di tong.
              </p>
            </div>
          </ScrollLinked>
        </div>
      </div>
      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
        <MapView />
      </div>
    </>
  );
}
