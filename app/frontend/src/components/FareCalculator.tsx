import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Calculator, MapPin, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FareEstimateData, FareEstimateRequest, getFareEstimate } from "@/lib/fareEstimate";
import { searchAddressDetailed } from "@/lib/bookRideAuth";
import { cn } from "@/lib/utils";

const allLocations = [
  "Chennai",
  "Coimbatore",
  "Vellore",
  "Madurai",
  "Tiruchirappalli",
  "Salem",
  "Tiruppur",
  "Kanchipuram",
  "Tiruvannamalai",
  "Ranipet",
  "Kumbakonam",
];

// Coordinates are only used to seed the detailed address lookup. The backend
// still resolves the final pickup/drop location and calculates the fare.
const locationCoordinates: Record<string, { latitude: number; longitude: number }> = {
  Chennai: { latitude: 13.0827, longitude: 80.2707 },
  Vellore: { latitude: 12.9165, longitude: 79.1325 },
  Coimbatore: { latitude: 11.0168, longitude: 76.9558 },
  Madurai: { latitude: 9.9252, longitude: 78.1198 },
  Tiruchirappalli: { latitude: 10.7905, longitude: 78.7047 },
  Salem: { latitude: 11.6643, longitude: 78.1460 },
  Kumbakonam: { latitude: 10.9601, longitude: 79.3845 },
  Tiruppur: { latitude: 11.1085, longitude: 77.3411 },
  Kanchipuram: { latitude: 12.8342, longitude: 79.7036 },
  Tiruvannamalai: { latitude: 12.2253, longitude: 79.0747 },
  Ranipet: { latitude: 12.9249, longitude: 79.3333 },
};

const routeUnavailableMessage =
  "This route is not available for fare calculation right now. Please select another pickup or destination. If you need help, call support at +91 8608606474.";

interface FareCalculatorProps {
  defaultFrom?: string;
  defaultTo?: string;
  compact?: boolean;
  showBookNowButton?: boolean;
  variant?: "default" | "localTaxi";
}

export default function FareCalculator({
  defaultFrom = "",
  defaultTo = "",
  compact = false,
  showBookNowButton = false,
  variant = "default",
}: FareCalculatorProps) {
  const [from, setFrom] = useState(defaultFrom);
  const [to, setTo] = useState(defaultTo);
  const [category, setCategory] = useState<FareEstimateRequest["category"]>("Economy Go");
  const [result, setResult] = useState<FareEstimateData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const destinationLocations = allLocations.filter((loc) => loc !== from);

  useEffect(() => {
    if (from && to === from) {
      setTo("");
    }
  }, [from, to]);

  const calculateFare = async () => {
    setIsLoading(true);
    setError("");
    setResult(null);

    try {
      const [fromMatches, toMatches] = await Promise.all([
        searchAddressDetailed(from, { allowLocalFallback: false, ...locationCoordinates[from] }),
        searchAddressDetailed(to, { allowLocalFallback: false, ...locationCoordinates[to] }),
      ]);
      const pickup = fromMatches.find((item) => typeof item.latitude === "number" && typeof item.longitude === "number");
      const drop = toMatches.find((item) => typeof item.latitude === "number" && typeof item.longitude === "number");

      if (!pickup || !drop) {
        throw new Error(routeUnavailableMessage);
      }
      const pickupZone = pickup.zone || pickup.city;
      if (!pickupZone) throw new Error(routeUnavailableMessage);

      const estimate = await getFareEstimate({
        category,
        zone: pickupZone,
        pickupLat: pickup.latitude as number,
        pickupLong: pickup.longitude as number,
        dropLat: drop.latitude as number,
        dropLong: drop.longitude as number,
      });
      setResult(estimate);
    } catch (err) {
      setError(err instanceof Error ? err.message : routeUnavailableMessage);
    } finally {
      setIsLoading(false);
    }
  };

  const isLocalTaxiVariant = variant === "localTaxi";

  return (
    <div
      className={cn(
        "bg-white border border-border",
        compact ? "p-4" : "p-6 shadow-lg",
        isLocalTaxiVariant
          ? "rounded-2xl border-white/70 p-6 shadow-[0_22px_60px_rgba(30,42,110,0.14)] md:p-8"
          : "rounded-xl"
      )}
    >
      <div className="flex items-center gap-2 mb-4">
        <Calculator className="w-5 h-5 text-primary" />
        <h2
          className={cn(
            "font-heading font-semibold",
            "text-2xl md:text-3xl",
            isLocalTaxiVariant && "text-[#1E2A6E]"
          )}
        >
          Fare Calculator
        </h2>
      </div>

      <div
        className={cn(
          "grid",
          compact ? "grid-cols-1 gap-3" : "grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4",
          isLocalTaxiVariant && "items-end md:grid-cols-[1fr_1fr_1fr_auto]"
        )}
      >
        <div>
          <Label className={cn("text-sm font-medium mb-1.5 block", isLocalTaxiVariant && "text-[#4B587C]")}>From</Label>
          <Select value={from} onValueChange={setFrom}>
            <SelectTrigger className="cursor-pointer">
              <SelectValue placeholder="Select pickup" />
            </SelectTrigger>
            <SelectContent side="bottom" avoidCollisions={false}>
              {allLocations.map((loc) => (
                <SelectItem key={loc} value={loc} className="cursor-pointer">{loc}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div>
          <Label className={cn("text-sm font-medium mb-1.5 block", isLocalTaxiVariant && "text-[#4B587C]")}>To</Label>
          <Select value={to} onValueChange={setTo}>
            <SelectTrigger className="cursor-pointer">
              <SelectValue placeholder="Select destination" />
            </SelectTrigger>
            <SelectContent side="bottom" avoidCollisions={false}>
              {destinationLocations.map((loc) => (
                <SelectItem key={loc} value={loc} className="cursor-pointer">{loc}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div>
          <Label className={cn("text-sm font-medium mb-1.5 block", isLocalTaxiVariant && "text-[#4B587C]")}>Category</Label>
          <Select value={category} onValueChange={(value) => setCategory(value as FareEstimateRequest["category"])}>
            <SelectTrigger className="cursor-pointer">
              <SelectValue />
            </SelectTrigger>
            <SelectContent side="bottom" avoidCollisions={false}>
              <SelectItem value="Economy Go" className="cursor-pointer">Economy Go</SelectItem>
              <SelectItem value="Comfort" className="cursor-pointer">Comfort</SelectItem>
              <SelectItem value="Premium" className="cursor-pointer">Premium</SelectItem>
              <SelectItem value="Premium XL" className="cursor-pointer">Premium XL</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-end">
            <Button
              onClick={calculateFare}
              className={cn(
                "w-full font-bold cursor-pointer shadow-sm",
                isLocalTaxiVariant
                  ? "min-w-36 bg-[#1E2A6E] text-white hover:bg-[#2E3A8C]"
                  : "bg-[#1E2A6E] text-white hover:bg-[#2E3A8C]"
              )}
              disabled={!from || !to || isLoading}
            >
            {isLoading ? "Calculating..." : isLocalTaxiVariant ? "Calculate fare" : "Calculate Fare"}
          </Button>
        </div>
      </div>

      {error && (
        <div className="mt-4 rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm text-slate-700">
          {error}
        </div>
      )}

      {result && (
        <div className="mt-4 p-4 bg-primary/5 rounded-lg border border-primary/20 animate-fade-in">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <MapPin className="w-4 h-4" />
              <span>{result.from}</span>
              <ArrowRight className="w-4 h-4" />
              <span>{result.to}</span>
            </div>
          </div>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-lg bg-white p-3 text-center">
              <p className="text-xs text-muted-foreground">Distance</p>
              <p className="font-semibold">{(result.estimatedDistance ?? result.distanceKm).toLocaleString()} km</p>
            </div>
            <div className="rounded-lg bg-white p-3 text-center">
              <p className="text-xs text-muted-foreground">Duration</p>
              <p className="font-semibold">{result.estimatedTime ?? result.duration}</p>
            </div>
            <div className="rounded-lg bg-white p-3 text-center">
              <p className="text-xs text-muted-foreground">Estimated Fare</p>
              <p className="font-heading font-bold text-2xl text-primary">₹{(result.totalAmount ?? result.estimatedFare).toLocaleString()}</p>
            </div>
          </div>
          <p className="text-xs text-muted-foreground mt-2">* Estimated fare. Actual fare may vary based on route, traffic, and tolls.</p>
          {showBookNowButton && (
            <div className="mt-4 flex justify-center sm:justify-end">
              <Link to="/book-ride">
                <Button className="bg-[#FFD700] hover:bg-[#E6C200] text-[#2E3A8C] font-bold cursor-pointer shadow-sm">
                  Book Now <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </Link>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
