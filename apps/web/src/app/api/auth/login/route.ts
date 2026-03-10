import { NextRequest, NextResponse } from 'next/server'

export async function GET(request: NextRequest) {
  // This is a placeholder for the Auth0 login route
  // In a real implementation, this would redirect to Auth0
  return NextResponse.redirect(new URL('/auth/login', request.url))
}
