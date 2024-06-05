"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { Wifi, WifiOff, Settings, LogOut } from "lucide-react"
import { useHttpPolling } from "@/hooks/useHttpPolling"
import { ConnectionSetupModal } from "@/components/connection-setup-modal"
import { toast } from "@/components/ui/use-toast"
import { Toaster } from "@/components/ui/toaster"
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card"
import {
  Table,
  TableHeader,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
} from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"

interface SpaceUnit {
  unitId: number
  inUse: boolean
  range: number | null
}

export default function AdminPage() {
  const router = useRouter()

  const [hostAddress, setHostAddress] = useState<string>("")
  const [showConfigModal, setShowConfigModal] = useState(false)

  const { spaceUnits: units, errorState, beginPolling, haltPolling } = useHttpPolling(hostAddress)
  const [isLoading, setIsLoading] = useState(false)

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
      toast({ title: "Data Retrieval Error", description: errorState, variant: "destructive" })
      setIsLoading(false)
    } else {
      setIsLoading(false)
    }
  }, [errorState])

  const handleConfigureHost = (address: string) => {
    localStorage.setItem("device_host", address)
    setHostAddress(address)
    setShowConfigModal(false)
    toast({ title: "Polling initiated", description: `http://${address}/ every 2s` })
    beginPolling(address)
    setIsLoading(true)
  }

  const isConnected = !!hostAddress && !errorState

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <Toaster />
      <div className="container mx-auto p-6">
        <div className="flex flex-col sm:flex-row justify-between items-center mb-6 space-y-4 sm:space-y-0">
          <h1 className="text-2xl sm:text-3xl font-bold">Administration Panel</h1>
          <div className="flex items-center space-x-2">
            {isConnected ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  haltPolling()
                  setHostAddress("")
                  toast({ title: "Polling halted" })
                }}
              >
                <WifiOff className="mr-1" /> Stop
              </Button>
            ) : (
              <Button variant="outline" size="sm" onClick={() => setShowConfigModal(true)}>
                <Wifi className="mr-1" /> Connect
              </Button>
            )}
            <Button variant="ghost" size="sm" onClick={() => router.push("/")}
            >
              <LogOut className="mr-1" /> Dashboard
            </Button>
          </div>
        </div>

        {errorState && (
          <Badge variant="destructive" className="mb-4">
            {errorState}
          </Badge>
        )}

        <Card>
          <CardHeader>
            <CardTitle>Space Units</CardTitle>
            <CardDescription>
              {isConnected
                ? `Polling http://${hostAddress}/ every 2s`
                : "Not connected"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Unit ID</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Range (cm)</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading && (
              <></>
                )}
                {!isLoading && units.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={3} className="text-center py-4">
                      No data
                    </TableCell>
                  </TableRow>
                )}
                {units.map((unit) => (
                  <TableRow key={unit.unitId}>
                    <TableCell>#{unit.unitId}</TableCell>
                    <TableCell>
                      <Badge
                        variant={unit.inUse ? "destructive" : "outline"}
                        className="capitalize"
                      >
                        {unit.inUse ? "In Use" : "Available"}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {unit.range !== null
                        ? unit.range.toFixed(1)
                        : "—"}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>

      <ConnectionSetupModal
        isOpen={showConfigModal}
        onClose={() => {
          if (!hostAddress) {
            toast({
              title: "Address Required",
              description: "Please enter your device's address",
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
