"use client"

import { Bell, Search, Settings, Radio } from "lucide-react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"

export function TopNavbar() {
    return (
        <header className="h-16 border-b border-border/50 bg-glass backdrop-blur-xl flex items-center justify-between px-6 sticky top-0 z-50">
            {/* Logo and Title */}
            <div className="flex items-center gap-3">
                <div className="h-9 w-9 rounded-lg bg-primary/20 flex items-center justify-center">
                    <Radio className="h-5 w-5 text-primary" />
                </div>
                <div>
                    <h1 className="text-lg font-semibold text-foreground tracking-tight">TransitPulse</h1>
                    <p className="text-xs text-muted-foreground">Fleet Management</p>
                </div>
            </div>

            {/* Center - Search */}
            <div className="hidden md:flex items-center gap-2 bg-secondary/50 rounded-lg px-4 py-2 border border-border/30 w-[320px]">
                <Search className="h-4 w-4 text-muted-foreground" />
                <input
                    type="text"
                    placeholder="Search buses, routes, stations..."
                    className="bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none w-full"
                />
                <kbd className="hidden sm:inline-flex h-5 select-none items-center gap-1 rounded border border-border/50 bg-muted px-1.5 font-mono text-[10px] font-medium text-muted-foreground">
                    <span className="text-xs">⌘</span>K
                </kbd>
            </div>

            {/* Right Side - Status, Notifications, Profile */}
            <div className="flex items-center gap-4">
                {/* Live Status Indicator */}
                <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary/10 border border-primary/30">
                    <span className="relative flex h-2 w-2">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-primary"></span>
                    </span>
                    <span className="text-xs font-medium text-primary">Live</span>
                </div>

                {/* Notifications */}
                <Button variant="ghost" size="icon" className="relative text-muted-foreground hover:text-foreground hover:bg-secondary/50">
                    <Bell className="h-5 w-5" />
                    <span className="absolute -top-0.5 -right-0.5 h-4 w-4 rounded-full bg-destructive text-[10px] font-medium text-destructive-foreground flex items-center justify-center">
                        3
                    </span>
                </Button>

                {/* Settings */}
                <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-foreground hover:bg-secondary/50">
                    <Settings className="h-5 w-5" />
                </Button>

                {/* Profile */}
                <div className="flex items-center gap-3 pl-4 border-l border-border/50">
                    <div className="hidden sm:block text-right">
                        <p className="text-sm font-medium text-foreground">Alex Chen</p>
                        <p className="text-xs text-muted-foreground">Fleet Manager</p>
                    </div>
                    <Avatar className="h-9 w-9 border-2 border-primary/30">
                        <AvatarImage src="https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=100&h=100&fit=crop&crop=face" alt="Alex Chen" />
                        <AvatarFallback className="bg-primary/20 text-primary text-sm">AC</AvatarFallback>
                    </Avatar>
                </div>
            </div>
        </header>
    )
}
