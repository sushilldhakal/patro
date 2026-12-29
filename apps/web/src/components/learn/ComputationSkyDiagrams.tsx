import { SunEarthMoonStudy } from "@/components/learn/SunEarthMoonStudy";
import { EquinoxPrecession } from "@/components/learn/EquinoxPrecession";
import { PrecessionCone } from "@/components/learn/PrecessionCone";
import { NakshatraReferenceTable, RashiReferenceTable } from "@vedic-patro/ui/kit/learn";

/** Geocentric ecliptic + rashi/nakshatra grid around Earth. */
export function EclipticBeltStudy() {
  return <SunEarthMoonStudy />;
}

/** Obliquity, equinox drift on fixed sidereal ring, and axial precession cone. */
export function PrecessionSkyStudy() {
  return (
    <>
      <EquinoxPrecession />
      <div className="mt-8">
        <PrecessionCone />
      </div>
    </>
  );
}

export function ComputationReferenceTables() {
  return (
    <>
      <RashiReferenceTable />
      <div className="mt-6">
        <NakshatraReferenceTable />
      </div>
    </>
  );
}
