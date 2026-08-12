export interface ValidationError {
  email?: string;
  password123?: string;
  fullname?: string;
  phone?: string;
  department?: string;
}

export function validateEmail(email: string): string | undefined {
  if (!email) {
    return "Email is required";
  }
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!re.test(email)) {
    return "Please enter a valid email address";
  }
  return undefined;
}

export function validatePassword(password: string): string | undefined {
  if (!password) {
    return "Password is required";
  }
  if (password.length < 6) {
    return "Password must be at least 6 characters long";
  }
  return undefined;
}

export function validateFullname(name: string): string | undefined {
  if (!name) {
    return "Full name is required";
  }
  if (name.trim().length < 3) {
    return "Full name must be at least 3 characters long";
  }
  return undefined;
}

export function validatePhone(phone?: string): string | undefined {
  if (!phone) return undefined;
  const re = /^\+?[1-9]\d{1,14}$/; // simple E.164 phone validation
  if (!re.test(phone.replace(/[\s()-]/g, ""))) {
    return "Please enter a valid phone number (e.g. +15551234567)";
  }
  return undefined;
}

export function validateDepartment(dept?: string): string | undefined {
  if (!dept) {
    return "Department is required";
  }
  return undefined;
}
