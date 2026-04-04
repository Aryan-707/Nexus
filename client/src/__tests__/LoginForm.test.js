/**
 * Login Form Tests
 * Tests form validation, submission, and UI interactions
 */

import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BrowserRouter } from 'react-router-dom';
import '@testing-library/jest-dom';
import AuthPage from '../pages/auth/AuthPage';

// Wrap component with Router for useNavigate
const renderWithRouter = (component) => {
  return render(<BrowserRouter>{component}</BrowserRouter>);
};

describe('Login Form', () => {
  beforeEach(() => {
    renderWithRouter(<AuthPage />);
  });

  // ── Rendering Tests ──

  test('renders login form by default', () => {
    expect(screen.getByText('Welcome Back')).toBeInTheDocument();
    expect(screen.getByText('Sign in to continue to your account')).toBeInTheDocument();
  });

  test('renders email input field', () => {
    const emailInputs = screen.getAllByPlaceholderText('Email');
    expect(emailInputs.length).toBeGreaterThan(0);
  });

  test('renders password input field', () => {
    const passwordInputs = screen.getAllByPlaceholderText('Password');
    expect(passwordInputs.length).toBeGreaterThan(0);
  });

  test('renders Sign In button', () => {
    expect(screen.getByText('Sign In')).toBeInTheDocument();
  });

  test('renders forgot password link', () => {
    expect(screen.getByText('Forgot Password?')).toBeInTheDocument();
  });

  // ── Form Switching ──

  test('switches to register form when "Sign Up" is clicked', () => {
    const signUpButton = screen.getByText('Sign Up');
    fireEvent.click(signUpButton);

    expect(screen.getByText('Create Account')).toBeInTheDocument();
    expect(screen.getByText('Join our community today')).toBeInTheDocument();
  });

  test('switches back to login form when "Sign In" link is clicked', () => {
    // First switch to register
    fireEvent.click(screen.getByText('Sign Up'));
    expect(screen.getByText('Create Account')).toBeInTheDocument();

    // Then switch back
    const signInButtons = screen.getAllByText('Sign In');
    // Click the one in the form-switch area (not the submit button)
    const switchButton = signInButtons.find(
      (btn) => btn.tagName.toLowerCase() === 'button' && btn.closest('.form-switch')
    );
    if (switchButton) {
      fireEvent.click(switchButton);
    }

    expect(screen.getByText('Welcome Back')).toBeInTheDocument();
  });

  // ── Validation Tests ──

  test('shows error when submitting empty email', async () => {
    const signInButton = screen.getByText('Sign In');
    fireEvent.click(signInButton);

    await waitFor(() => {
      expect(screen.getByText('Email is required')).toBeInTheDocument();
    });
  });

  test('shows error when submitting empty password', async () => {
    const signInButton = screen.getByText('Sign In');
    fireEvent.click(signInButton);

    await waitFor(() => {
      expect(screen.getByText('Password is required')).toBeInTheDocument();
    });
  });

  test('shows error for invalid email format', async () => {
    const emailInputs = screen.getAllByPlaceholderText('Email');
    // Use the first email input (login form)
    fireEvent.change(emailInputs[0], { target: { value: 'invalid-email', name: 'email' } });

    const signInButton = screen.getByText('Sign In');
    fireEvent.click(signInButton);

    await waitFor(() => {
      expect(screen.getByText('Email is invalid')).toBeInTheDocument();
    });
  });

  test('shows error for password less than 6 characters', async () => {
    const emailInputs = screen.getAllByPlaceholderText('Email');
    const passwordInputs = screen.getAllByPlaceholderText('Password');

    fireEvent.change(emailInputs[0], { target: { value: 'test@test.com', name: 'email' } });
    fireEvent.change(passwordInputs[0], { target: { value: '12345', name: 'password' } });

    const signInButton = screen.getByText('Sign In');
    fireEvent.click(signInButton);

    await waitFor(() => {
      expect(screen.getByText('Password must be at least 6 characters')).toBeInTheDocument();
    });
  });

  // ── Password Toggle ──

  test('toggles password visibility', () => {
    const passwordInputs = screen.getAllByPlaceholderText('Password');
    expect(passwordInputs[0]).toHaveAttribute('type', 'password');

    // Find and click the toggle button
    const toggleButtons = document.querySelectorAll('.password-toggle');
    if (toggleButtons.length > 0) {
      fireEvent.click(toggleButtons[0]);
      expect(passwordInputs[0]).toHaveAttribute('type', 'text');
    }
  });

  // ── Input Changes ──

  test('clears errors when user starts typing', async () => {
    // Submit empty form to trigger errors
    const signInButton = screen.getByText('Sign In');
    fireEvent.click(signInButton);

    await waitFor(() => {
      expect(screen.getByText('Email is required')).toBeInTheDocument();
    });

    // Start typing in email field
    const emailInputs = screen.getAllByPlaceholderText('Email');
    fireEvent.change(emailInputs[0], { target: { value: 't', name: 'email' } });

    await waitFor(() => {
      expect(screen.queryByText('Email is required')).not.toBeInTheDocument();
    });
  });
});
