"use client"

import { useEffect, useState, useRef } from "react"
import {
  Wifi,
  WifiOff,
  Car,
  AlertTriangle,
  MapPin,
  Shield,
  Settings,
} from "lucide-react"
import { useRouter } from "next/navigation"
import { ConnectionSetupModal } from "@/components/connection-setup-modal"
import { useHttpPolling } from "@/hooks/useHttpPolling"
import { toast } from "@/components/ui/use-toast"
import { Toaster } from "@/components/ui/toaster"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { motion } from "framer-motion"
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from "@radix-ui/react-dropdown-menu"

interface SpaceUnit {
  unitId: number
  inUse: boolean
  range: number | null
}

export default function Dashboard() {
  const router = useRouter()

  const [hostAddress, setHostAddress] = useState<string>("")
  const [showConfigModal, setShowConfigModal] = useState(false)

  const { spaceUnits: units, errorState, beginPolling, haltPolling } = useHttpPolling(hostAddress)
  const [isLoading, setIsLoading] = useState(false)

  const disconnectionTimestamps = useRef<Record<number, number>>({})

  useEffect(() => {
    const stored = localStorage.getItem("device_host")
    if (stored) {
      setHostAddress(stored)
      beginPolling(stored)
      setIsLoading(true)
    } else {
      setShowConfigModal(true)
    }
  }, [beginPolling])

  useEffect(() => {
    if (errorState) {
      toast({
        title: "Data Retrieval Error",
        description: errorState,
        variant: "destructive",
      })
      setIsLoading(false)
    } else {
      setIsLoading(false)
    }
  }, [errorState])

  const handleChangeHost = () => setShowConfigModal(true)

  const handleConfigureHost = (address: string) => {
    localStorage.setItem("device_host", address)
    setHostAddress(address)
    setShowConfigModal(false)
    toast({
      title: "Polling initiated",
      description: `http://${address}/ every 2s`,
    })
    beginPolling(address)
    setIsLoading(true)
  }

  const isConnected = !!hostAddress && !errorState

  const determineUnitState = (unit: SpaceUnit) => {
    const currentTime = Date.now()
    if (unit.range !== null && unit.range < 0) {
      if (!disconnectionTimestamps.current[unit.unitId]) {
        disconnectionTimestamps.current[unit.unitId] = currentTime
      }
      if (currentTime - disconnectionTimestamps.current[unit.unitId] > 1000) {
        return 'disconnected'
      }
    } else {
      delete disconnectionTimestamps.current[unit.unitId]
    }
    
    if (unit.range !== null && unit.range >= 1 && unit.range <= 5) {
      return 'danger'
    }
    
    return unit.inUse ? 'occupied' : 'vacant'
  }

  return (
    <div className="relative min-h-screen bg-gradient-to-b from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-950">
      <Toaster />
      <div className="container mx-auto py-8 px-4">
        <header className="mb-8 flex flex-col-reverse gap-4 md:flex-row md:items-center md:justify-between">
          <div className="text-center md:text-left mb-4 md:mb-0">
            <h1 className="text-4xl font-extrabold mb-2 text-transparent bg-clip-text bg-gradient-to-r from-teal-400 to-emerald-400">
              Proximity Detection Monitor
            </h1>
            <div className="flex items-center justify-center md:justify-start gap-2 text-gray-600 dark:text-gray-400">
              <p className="font-medium">
                {isConnected
                  ? `Polling http://${hostAddress}/ every 2s`
                  : "Not connected"}
              </p>
              {isConnected ? <Wifi className="text-green-500" /> : <WifiOff className="animate-pulse text-red-500" />}
            </div>
          </div>
          <div className="flex items-end justify-end md:items-center  gap-3">
            {!isConnected && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowConfigModal(true)}
                className="flex items-center gap-1"
              >
                <Wifi className="h-4 w-4" />
                Connect
              </Button>
            )}

            <Button
              variant="outline"
              size="sm"
              onClick={() => router.push("/admin")}
              className="flex items-center gap-1"
            >
              <Shield className="h-4 w-4" />
              Admin
            </Button>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="hover:bg-gray-200 dark:hover:bg-gray-700 transition">
                  <Settings className="h-5 w-5 text-gray-700 dark:text-gray-200" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                className="z-50 w-48 rounded-2xl bg-white dark:bg-gray-800 shadow-2xl border border-gray-200 dark:border-gray-700 py-2"
              >
                <DropdownMenuItem
                  onClick={handleChangeHost}
                  className="flex items-center gap-2 px-4 py-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition cursor-pointer"
                >
                  <Settings className="h-4 w-4 text-teal-500" />
                  Change Device Address
                </DropdownMenuItem>
                <DropdownMenuSeparator className="my-1 bg-gray-200 dark:bg-gray-700" />
                {hostAddress && (
                  <div className="px-4 py-2 text-sm text-gray-500 dark:text-gray-400">
                    <p className="font-semibold">Current Device:</p>
                    <p>{hostAddress}</p>
                  </div>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        {errorState && (
          <Alert variant="destructive" className="mb-4">
            <AlertTriangle className="h-4 w-4" />
            <AlertTitle>Data Retrieval Error</AlertTitle>
            <AlertDescription>{errorState}</AlertDescription>
          </Alert>
        )}

        {isConnected ? (
          <div className="grid grid-cols-2 md:grid-cols-3 gap-6">
            {units.map((unit) => {
              const state = determineUnitState(unit)
              const isDisconnected = state === 'disconnected'
              const isDanger = state === 'danger'
              return (
                <motion.div
                  key={unit.unitId}
                  layout
                  initial={{ opacity: 0.8 }}
                  animate={{ 
                    opacity: 1
                  }}
                  transition={{ 
                    duration: 0.2
                  }}
                  className={cn(
                    "relative rounded-xl p-6 shadow-xl  dark:bg-gray-800 transition-colors",
                    isDisconnected
                      ? "border-2 border-black"
                      : isDanger
                      ? "border-2 border-yellow-500 bg-red-600 text-white"
                      : state === "occupied"
                      ? "border-2 border-red-400"
                      : "border-2 border-emerald-400"
                  )}
                >
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-xl font-semibold">Unit #{unit.unitId}</h2>
                    <div
                      className={cn(
                        "w-4 h-4 rounded-full",
                        isDisconnected
                          ? "bg-black"
                          : isDanger
                          ? "bg-white"
                          : state === "occupied"
                          ? "bg-red-500"
                          : "bg-emerald-500"
                      )}
                    />
                  </div>
                  <div className="flex items-center mb-3">
                    <Car
                      className={cn(
                        "mr-2 h-5 w-5",
                        isDisconnected
                          ? ""
                          : isDanger
                          ? ""
                          : state === "occupied"
                          ? "text-red-500"
                          : "text-emerald-500"
                      )}
                    />
                    <span className="font-medium capitalize">
                      {isDisconnected ? 'Not connected' : state}
                    </span>
                  </div>
                  <div className="flex items-center">
                    <MapPin className={cn(
                      "mr-2 h-5 w-5", 
                      isDisconnected 
                        ? "" 
                        : isDanger 
                        ? "" 
                        : "text-gray-500"
                    )} />
                    <span className={cn(
                      "text-sm", 
                      isDisconnected 
                        ? "" 
                        : isDanger 
                        ? " font-semibold" 
                        : "text-gray-600"
                    )}>                  
                      Range: {isDisconnected || unit.range === null ? "N/A" : `${unit.range.toFixed(1)} cm`}
                    </span>
                  </div>
                </motion.div>
              )
            })}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-16">
            <WifiOff className="h-12 w-12 text-gray-400 mb-4" />
            <p className="text-lg text-gray-600 dark:text-gray-400">
              Please connect to your device to view units
            </p>
            <Button
              onClick={() => setShowConfigModal(true)}
              className="mt-4 bg-gradient-to-r from-teal-400 to-emerald-400 text-white hover:from-teal-500 hover:to-emerald-500"
            >
              Set Device Address
            </Button>
          </div>
        )}
      </div>

      <ConnectionSetupModal
        isOpen={showConfigModal}
        onClose={() => {
          if (!hostAddress) {
            toast({
              title: "Address Required",
              description: "Enter your device's address to proceed.",
              variant: "destructive",
            })
          } else {
            setShowConfigModal(false)
          }
        }}
        onSave={handleConfigureHost}
        initialValue={hostAddress}
      />
    </div>
  )
}