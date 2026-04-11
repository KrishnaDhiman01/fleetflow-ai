"use client"

import { Map, Layers, ZoomIn, ZoomOut, Locate, Bus, MapPin } from "lucide-react"
import { Button } from "@/components/ui/button"

export function MapArea() {
    return (
        <div className="flex-1 relative overflow-hidden bg-background">
            {/* Map Placeholder */}
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-secondary/50 via-background to-background">
                {/* Grid Pattern */}
                <div
                    className="absolute inset-0 opacity-20"
                    style={{
                        backgroundImage: `
              linear-gradient(to right, var(--border) 1px, transparent 1px),
              linear-gradient(to bottom, var(--border) 1px, transparent 1px)
            `,
                        backgroundSize: '40px 40px'
                    }}
                />

                {/* Decorative Routes */}
                <svg className="absolute inset-0 w-full h-full opacity-30" preserveAspectRatio="none">
                    <defs>
                        <linearGradient id="routeGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                            <stop offset="0%" stopColor="var(--primary)" stopOpacity="0.2" />
                            <stop offset="50%" stopColor="var(--primary)" stopOpacity="0.8" />
                            <stop offset="100%" stopColor="var(--primary)" stopOpacity="0.2" />
                        </linearGradient>
                    </defs>
                    <path
                        d="M 100 200 Q 300 100 500 300 T 900 200"
                        fill="none"
                        stroke="url(#routeGradient)"
                        strokeWidth="3"
                        strokeDasharray="10 5"
                        className="animate-dash"
                    />
                    <path
                        d="M 200 400 Q 400 300 600 450 T 1000 350"
                        fill="none"
                        stroke="url(#routeGradient)"
                        strokeWidth="2"
                        strokeDasharray="8 4"
                        className="animate-dash"
                        style={{ animationDelay: '1s' }}
                    />
                </svg>

                {/* Bus Marker (Animated) */}
                <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2">
                    <div className="relative">
                        <div className="absolute -inset-4 bg-primary/20 rounded-full animate-ping" />
                        <div className="absolute -inset-2 bg-primary/30 rounded-full animate-pulse" />
                        <div className="relative h-12 w-12 rounded-xl bg-primary flex items-center justify-center shadow-lg shadow-primary/30 border-2 border-primary-foreground/20">
                            <Bus className="h-6 w-6 text-primary-foreground" />
                        </div>
                    </div>
                </div>

                {/* Destination Marker */}
                <div className="absolute top-2/3 right-1/4">
                    <div className="relative">
                        <div className="h-10 w-10 rounded-full bg-success/20 border-2 border-success flex items-center justify-center">
                            <MapPin className="h-5 w-5 text-success" />
                        </div>
                        <div className="absolute -bottom-6 left-1/2 -translate-x-1/2 whitespace-nowrap">
                            <span className="text-xs font-medium text-foreground bg-card px-2 py-1 rounded border border-border/50">GEHU Campus</span>
                        </div>
                    </div>
                </div>

                {/* Other Bus Markers */}
                <div className="absolute top-1/4 left-1/4">
                    <div className="h-8 w-8 rounded-lg bg-muted flex items-center justify-center border border-border/50 opacity-60">
                        <Bus className="h-4 w-4 text-muted-foreground" />
                    </div>
                </div>
                <div className="absolute bottom-1/3 left-1/3">
                    <div className="h-8 w-8 rounded-lg bg-muted flex items-center justify-center border border-border/50 opacity-60">
                        <Bus className="h-4 w-4 text-muted-foreground" />
                    </div>
                </div>
            </div>

            {/* Map Controls */}
            <div className="absolute top-4 right-4 flex flex-col gap-2">
                <div className="bg-glass backdrop-blur-xl rounded-lg border border-border/30 overflow-hidden">
                    <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-foreground hover:bg-secondary/50 rounded-none border-b border-border/30">
                        <ZoomIn className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-foreground hover:bg-secondary/50 rounded-none">
                        <ZoomOut className="h-4 w-4" />
                    </Button>
                </div>
                <Button variant="ghost" size="icon" className="bg-glass backdrop-blur-xl border border-border/30 text-muted-foreground hover:text-foreground hover:bg-secondary/50">
                    <Layers className="h-4 w-4" />
                </Button>
                <Button variant="ghost" size="icon" className="bg-glass backdrop-blur-xl border border-border/30 text-primary hover:text-primary hover:bg-primary/10">
                    <Locate className="h-4 w-4" />
                </Button>
            </div>

            {/* Map Type Selector */}
            <div className="absolute top-4 left-4 flex items-center gap-2 bg-glass backdrop-blur-xl rounded-lg border border-border/30 p-1">
                <button className="px-3 py-1.5 text-xs font-medium text-foreground bg-secondary rounded-md">Map</button>
                <button className="px-3 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors">Satellite</button>
                <button className="px-3 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors">Traffic</button>
            </div>

            {/* Bottom Info Bar */}
            <div className="absolute bottom-4 left-4 right-4">
                <div className="bg-glass backdrop-blur-xl rounded-xl border border-border/30 p-4">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-6">
                            <div className="flex items-center gap-2">
                                <Map className="h-4 w-4 text-primary" />
                                <span className="text-sm font-medium text-foreground">Route 15 - Express Line</span>
                            </div>
                            <div className="h-4 w-px bg-border/50" />
                            <div className="flex items-center gap-4 text-sm text-muted-foreground">
                                <span>12 Stops</span>
                                <span>•</span>
                                <span>28.5 km total</span>
                                <span>•</span>
                                <span>Est. 45 min</span>
                            </div>
                        </div>
                        <div className="flex items-center gap-3">
                            <div className="flex items-center gap-2">
                                <span className="h-2 w-2 rounded-full bg-primary" />
                                <span className="text-xs text-muted-foreground">Active Bus</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <span className="h-2 w-2 rounded-full bg-success" />
                                <span className="text-xs text-muted-foreground">Destination</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <span className="h-2 w-2 rounded-full bg-muted-foreground" />
                                <span className="text-xs text-muted-foreground">Other Buses</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Gradient Overlays */}
            <div className="absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-background/80 to-transparent pointer-events-none" />
            <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-background/80 to-transparent pointer-events-none" />
        </div>
    )
}
