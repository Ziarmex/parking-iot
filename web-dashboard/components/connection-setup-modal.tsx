"use client"

import type React from "react"
import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Wifi } from "lucide-react"

interface ConnectionSetupModalProps {
  isOpen: boolean
  onClose: () => void
  onSave: (hostAddress: string) => void
  initialValue?: string
}

export function ConnectionSetupModal({ isOpen, onClose, onSave, initialValue = "" }: ConnectionSetupModalProps) {
  const [hostAddress, setHostAddress] = useState(initialValue)
  const [isValidating, setIsValidating] = useState(false)
  const [error, setError] = useState("")

  useEffect(() => {
    setHostAddress(initialValue)
  }, [initialValue])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")

    if (!hostAddress.trim()) {
      setError("Please enter an IP address or domain name")
      return
    }

    let cleanedAddress = hostAddress.trim()
    if (cleanedAddress.startsWith("http://")) {
      cleanedAddress = cleanedAddress.substring(7)
    } else if (cleanedAddress.startsWith("https://")) {
      cleanedAddress = cleanedAddress.substring(8)
    }

    cleanedAddress = cleanedAddress.split("/")[0]

    setIsValidating(true)

    try {
      onSave(cleanedAddress)
    } catch (error) {
      console.error("Error saving host address:", error)
      setError("Failed to save device address")
    } finally {
      setIsValidating(false)
    }
  }
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[425px] bg-white/90 dark:bg-gray-900/90 backdrop-blur-sm border-teal-500/20">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold flex items-center gap-2">
            <Wifi className="h-5 w-5 text-teal-500 animate-pulse" />
            Configure Device Connection
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="hostAddress" className="text-sm font-medium text-gray-700 dark:text-gray-300">
              Device IP Address or Hostname
            </Label>
            <Input
              id="hostAddress"
              value={hostAddress}
              onChange={(e) => setHostAddress(e.target.value)}
              placeholder="e.g. 192.168.1.100 or device.local"
              className="border-teal-500/20 focus-visible:ring-teal-500"
              required
            />
            {error && <p className="text-sm text-red-500">{error}</p>}
            <p className="text-xs text-gray-500 dark:text-gray-400">
              The monitor will poll <code>http://{`[your-input]`}/</code> every 2 seconds to fetch availability data.
            </p>
          </div>

          <DialogFooter className="pt-4 flex justify-end space-x-2">
            {initialValue && (
              <Button type="button" variant="outline" onClick={onClose} disabled={isValidating}>
                Cancel
              </Button>
            )}
            <Button
              type="submit"
              disabled={isValidating}
              className="bg-gradient-to-r from-teal-500 to-emerald-500 text-white hover:from-teal-600 hover:to-emerald-600"
            >
              {isValidating ? "Saving..." : initialValue ? "Update Connection" : "Start Polling"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
