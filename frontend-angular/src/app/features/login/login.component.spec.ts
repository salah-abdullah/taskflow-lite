import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { LoginComponent } from './login.component';

describe('LoginComponent validation', () => {
  let cmp: LoginComponent;
  let http: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    cmp = TestBed.createComponent(LoginComponent).componentInstance;
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('shows no messages before the first submit', () => {
    expect(cmp.errors()).toEqual({});
  });

  it('blocks an empty sign-in without calling the server', () => {
    cmp.submit();

    expect(cmp.errors()).toEqual({ email: 'Enter your email.', password: 'Enter your password.' });
    expect(cmp.loading()).toBe(false);
  });

  it('rejects a malformed email', () => {
    cmp.email = 'not-an-email';
    cmp.password = 'whatever';
    cmp.submit();

    expect(cmp.errors().email).toBe('Enter a valid email address.');
  });

  it('requires a name and an 8+ character password when registering', () => {
    cmp.setMode('register');
    cmp.name = '   ';
    cmp.email = 'a@b.co';
    cmp.password = 'short';
    cmp.submit();

    expect(cmp.errors()).toEqual({
      name: 'Enter your name.',
      password: 'Use at least 8 characters.',
    });
  });

  it('does not apply the 8-character rule to an existing account signing in', () => {
    cmp.email = 'a@b.co';
    cmp.password = 'short';
    cmp.submit();

    expect(cmp.errors()).toEqual({});
    http.expectOne((r) => r.url.endsWith('/auth/login')).flush({}, { status: 401, statusText: '' });
  });

  it('clears the messages when switching mode', () => {
    cmp.submit();
    cmp.setMode('register');

    expect(cmp.errors()).toEqual({});
  });
});
