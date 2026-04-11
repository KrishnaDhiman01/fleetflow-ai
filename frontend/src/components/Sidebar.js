"use client"

import { useEffect, useState } from "react"
import { Bus, MapPin, Users, Navigation, Clock, Gauge, Sparkles, TrendingUp, AlertCircle } from "lucide-react"
import { cn } from "@/lib/utils"

export function Sidebar() {
    const [distance, setDistance] = useState(12.4)
    const [occupancy, setOccupancy] = useState(67)
    const [eta, setEta] = useState(18)
    const [speed, setSpeed] = useState(42)

    // Simulate real-time updates
    useEffect(() => {
        const interval = setInterval(() => {
            setDistance((prev) => Math.max(0.1, prev - 0.05 + (Math.random() * 0.02 - 0.01)))
            setOccupancy((prev) => Math.min(100, Math.max(20, prev + Math.floor(Math.random() * 5) - 2)))
            setEta((prev) => Math.max(1, prev - 0.05 + (Math.random() * 0.02)))
            setSpeed((prev) => Math.max(0, Math.min(60, prev + Math.floor(Math.random() * 6) - 3)))
        }, 2000)
        return () => clearInterval(interval)
    }, [])

    const getOccupancyColor = (value) => {
        if (value < 50) return "text-success"
        if (value < 80) return "text-warning"
        return "text-destructive"
    }

    const getOccupancyBg = (value) => {
        if (value < 50) return "bg-success"
        if (value < 80) return "bg-warning"
        return "bg-destructive"
    }

    return (
        <aside className="w-80 border-r border-border/50 bg-glass backdrop-blur-xl flex flex-col h-full">
            {/* Bus Info Header */}
            <div className="p-5 border-b border-border/30">
                <div className="flex items-center gap-3 mb-4">
                    <div className="h-12 w-12 rounded-xl bg-primary/20 flex items-center justify-center border border-primary/30">
                        <Bus className="h-6 w-6 text-primary" />
                    </div>
                    <div>
                        <div className="flex items-center gap-2">
                            <h2 className="text-xl font-bold text-foreground">BUS-2847</h2>
                            <span className="px-2 py-0.5 text-[10px] font-medium bg-primary/20 text-primary rounded-full border border-primary/30">
                                Active
                            </span>
                        </div>
                        <p className="text-sm text-muted-foreground">Route 15 - Express</p>
                    </div>
                </div>

                {/* Quick Stats */}
                <div className="grid grid-cols-2 gap-3">
                    <div className="p-3 rounded-lg bg-secondary/50 border border-border/30">
                        <div className="flex items-center gap-2 text-muted-foreground mb-1">
                            <Gauge className="h-3.5 w-3.5" />
                            <span className="text-[11px] uppercase tracking-wider">Speed</span>
                        </div>
                        <p className="text-lg font-semibold text-foreground">{speed} <span className="text-xs text-muted-foreground">km/h</span></p>
                    </div>
                    <div className="p-3 rounded-lg bg-secondary/50 border border-border/30">
                        <div className="flex items-center gap-2 text-muted-foreground mb-1">
                            <Clock className="h-3.5 w-3.5" />
                            <span className="text-[11px] uppercase tracking-wider">ETA</span>
                        </div>
                        <p className="text-lg font-semibold text-foreground">{eta.toFixed(0)} <span className="text-xs text-muted-foreground">min</span></p>
                    </div>
                </div>
            </div>

            {/* Distance to Destination */}
            <div className="p-5 border-b border-border/30">
                <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                        <Navigation className="h-4 w-4 text-primary" />
                        <span className="text-sm font-medium text-foreground">Distance to GEHU</span>
                    </div>
                    <span className="text-xs text-muted-foreground">Live</span>
                </div>

                <div className="relative">
                    <div className="flex items-baseline gap-1">
                        <span className="text-4xl font-bold text-foreground tabular-nums">{distance.toFixed(1)}</span>
                        <span className="text-lg text-muted-foreground">km</span>
                    </div>

                    {/* Visual Progress */}
                    <div className="mt-4 flex items-center gap-3">
                        <div className="flex-1 h-2 bg-secondary rounded-full overflow-hidden">
                            <div
                                className="h-full bg-gradient-to-r from-primary/50 to-primary rounded-full transition-all duration-1000"
                                style={{ width: `${Math.max(0, (1 - distance / 15) * 100)}%` }}
                            />
                        </div>
                        <MapPin className="h-5 w-5 text-primary" />
                    </div>

                    <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
                        <span>Current Position</span>
                        <span className="flex items-center gap-1">
                            <MapPin className="h-3 w-3" />
                            GEHU Campus
                        </span>
                    </div>
                </div>
            </div>

            {/* AI Occupancy */}
            <div className="p-5 flex-1">
                <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                        <Users className="h-4 w-4 text-primary" />
                        <span className="text-sm font-medium text-foreground">Occupancy Level</span>
                    </div>
                    <div className="flex items-center gap-1.5 px-2 py-1 rounded-full bg-primary/10 border border-primary/30">
                        <Sparkles className="h-3 w-3 text-primary" />
                        <span className="text-[10px] font-medium text-primary">AI-Powered</span>
                    </div>
                </div>

                {/* Occupancy Display */}
                <div className="relative">
                    <div className="flex items-center justify-between mb-2">
                        <span className={cn("text-5xl font-bold tabular-nums", getOccupancyColor(occupancy))}>
                            {occupancy}%
                        </span>
                        <div className="text-right">
                            <p className="text-sm text-muted-foreground">{Math.round(occupancy * 0.45)} / 45</p>
                            <p className="text-xs text-muted-foreground">passengers</p>
                        </div>
                    </div>

                    {/* Progress Bar */}
                    <div className="h-4 bg-secondary rounded-full overflow-hidden border border-border/30">
                        <div
                            className={cn("h-full rounded-full transition-all duration-1000 relative", getOccupancyBg(occupancy))}
                            style={{ width: `${occupancy}%` }}
                        >
                            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent animate-shimmer" />
                        </div>
                    </div>

                    {/* Capacity Markers */}
                    <div className="flex justify-between mt-2 text-[10px] text-muted-foreground">
                        <span>0%</span>
                        <span className="text-success">Low</span>
                        <span className="text-warning">Medium</span>
                        <span className="text-destructive">High</span>
                        <span>100%</span>
                    </div>
                </div>

                {/* AI Prediction */}
                <div className="mt-6 p-4 rounded-xl bg-secondary/30 border border-border/30">
                    <div className="flex items-center gap-2 mb-3">
                        <TrendingUp className="h-4 w-4 text-primary" />
                        <span className="text-xs font-medium text-foreground">AI Prediction</span>
                    </div>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                        Expected <span className="text-warning font-medium">+12%</span> increase at next stop (Central Station).
                        Recommend dispatching backup bus on Route 15.
                    </p>
                </div>

                {/* Alert */}
                <div className="mt-4 p-3 rounded-lg bg-warning/10 border border-warning/30 flex items-start gap-3">
                    <AlertCircle className="h-4 w-4 text-warning mt-0.5" />
                    <div>
                        <p className="text-xs font-medium text-warning">Approaching Capacity</p>
                        <p className="text-xs text-muted-foreground mt-0.5">Consider alternate routing</p>
                    </div>
                </div>
            </div>

            {/* Footer Stats */}
            <div className="p-4 border-t border-border/30 bg-secondary/20">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>Last updated: Just now</span>
                    <span className="flex items-center gap-1">
                        <span className="h-1.5 w-1.5 rounded-full bg-success animate-pulse" />
                        Connected
                    </span>
                </div>
            </div>
        </aside>
    )
}
