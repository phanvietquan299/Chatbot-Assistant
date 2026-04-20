import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'

import { LoginPage } from './LoginPage'
import { clearAuthSession } from '../../shared/lib/auth'

const navigateMock = vi.fn()

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom')
  return {
    ...actual,
    useNavigate: () => navigateMock,
  }
})

describe('LoginPage', () => {
  beforeEach(() => {
    clearAuthSession()
    navigateMock.mockReset()
    vi.stubGlobal('fetch', vi.fn())
  })

  it('logs in and stores the auth session', async () => {
    const accessToken = `header.${btoa(JSON.stringify({ exp: Math.ceil(Date.now() / 1000) + 300 }))}.signature`
    const fetchMock = vi.mocked(globalThis.fetch)
    fetchMock.mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          access_token: accessToken,
          refresh_token: 'refresh-token',
          user: {
            role: 'STUDENT',
            full_name: 'Student One',
            email: 'student@example.com',
            allowed_subjects: [1, 2],
          },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    )

    render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>,
    )

    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'student@example.com' } })
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'student12345' } })
    fireEvent.click(screen.getByRole('button', { name: 'Login' }))

    await waitFor(() => expect(fetchMock).toHaveBeenCalled())

    expect(window.localStorage.getItem('authToken')).toBe(accessToken)
    expect(window.localStorage.getItem('authRole')).toBe('STUDENT')
    expect(window.localStorage.getItem('authDisplayName')).toBe('Student One')
    expect(navigateMock).toHaveBeenCalledWith('/student', { replace: true })
  })
})