// Ephemeral data store for space units and bookings
// Production implementation would use persistent storage

interface SpaceUnit {
  unitId: number
  inUse: boolean
  bookedBy?: string
  bookedUntil?: string
}

interface Booking {
  bookingId: string
  unitId: number
  userIdentifier: string
  startTimestamp: string
  endTimestamp: string
}

const spaceUnits: SpaceUnit[] = Array.from({ length: 6 }, (_, i) => ({
  unitId: i + 1,
  inUse: false,
}))

let activeBookings: Booking[] = []

function createUniqueId(): string {
  return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15)
}

export function getAllUnits(): SpaceUnit[] {
  return spaceUnits
}

export function getUnitById(unitId: number): SpaceUnit | undefined {
  return spaceUnits.find((unit) => unit.unitId === unitId)
}

export function modifyUnitStatus(unitId: number, inUse: boolean): SpaceUnit | null {
  const unitIndex = spaceUnits.findIndex((unit) => unit.unitId === unitId)

  if (unitIndex === -1) return null

  spaceUnits[unitIndex] = {
    ...spaceUnits[unitIndex],
    inUse,
  }

  return spaceUnits[unitIndex]
}

export function modifyMultipleUnits(updates: { unitId: number; inUse: boolean }[]): void {
  updates.forEach((update) => {
    const unitIndex = spaceUnits.findIndex((unit) => unit.unitId === update.unitId)
    if (unitIndex !== -1) {
      spaceUnits[unitIndex] = {
        ...spaceUnits[unitIndex],
        inUse: update.inUse,
      }
    }
  })
}

export function addBooking(unitId: number, userIdentifier: string, durationMinutes: number): Booking {
  const startTimestamp = new Date()
  const endTimestamp = new Date(startTimestamp.getTime() + durationMinutes * 60 * 1000)

  const booking: Booking = {
    bookingId: createUniqueId(),
    unitId,
    userIdentifier,
    startTimestamp: startTimestamp.toISOString(),
    endTimestamp: endTimestamp.toISOString(),
  }

  activeBookings.push(booking)

  const unitIndex = spaceUnits.findIndex((unit) => unit.unitId === unitId)
  if (unitIndex !== -1) {
    spaceUnits[unitIndex] = {
      ...spaceUnits[unitIndex],
      bookedBy: userIdentifier,
      bookedUntil: endTimestamp.toISOString(),
    }
  }

  setTimeout(
    () => {
      invalidateBooking(booking.bookingId)
    },
    durationMinutes * 60 * 1000,
  )

  return booking
}

function invalidateBooking(bookingId: string): void {
  const bookingIndex = activeBookings.findIndex((b) => b.bookingId === bookingId)

  if (bookingIndex === -1) return

  const booking = activeBookings[bookingIndex]

  activeBookings = activeBookings.filter((b) => b.bookingId !== bookingId)

  const unitIndex = spaceUnits.findIndex((unit) => unit.unitId === booking.unitId)
  if (unitIndex !== -1) {
    spaceUnits[unitIndex] = {
      ...spaceUnits[unitIndex],
      bookedBy: undefined,
      bookedUntil: undefined,
    }
  }
}

export function getAllBookings(): Booking[] {
  return activeBookings
}

export function getBookingsForUnit(unitId: number): Booking[] {
  return activeBookings.filter((b) => b.unitId === unitId)
}

export function getBookingsForUser(userIdentifier: string): Booking[] {
  return activeBookings.filter((b) => b.userIdentifier === userIdentifier)
}
