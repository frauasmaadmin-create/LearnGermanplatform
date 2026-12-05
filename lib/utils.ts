import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function getPublicOrigin(origin?: string): string {
  if (origin) return origin;
  if (typeof window !== 'undefined') {
    return window.location.origin;
  }
  return '';
}
