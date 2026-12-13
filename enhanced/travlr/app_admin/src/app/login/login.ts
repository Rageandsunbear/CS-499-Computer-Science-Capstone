import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';

import { AuthenticationService } from '../services/authentication';
import { User } from '../models/user';
import { getApiErrorMessage } from '../utils/api-error';

@Component({
  selector: 'app-login',
  imports: [CommonModule, FormsModule],
  templateUrl: './login.html',
  styleUrl: './login.css'
})
export class Login {
  public formError = '';
  public signingIn = false;

  credentials = {
    email: '',
    password: ''
  };

  constructor(
    private router: Router,
    private authenticationService: AuthenticationService
  ) { }

  public onLoginSubmit(): void {
    this.formError = '';
    if (!this.credentials.email || !this.credentials.password) {
      this.formError = 'Email and password are required, please try again';
      return;
    }
    this.doLogin();
  }

  private doLogin(): void {
    const user = { email: this.credentials.email, name: '' } as User;
    this.signingIn = true;
    this.authenticationService.login(user, this.credentials.password).subscribe({
      next: () => this.router.navigate(['']),
      error: (err: unknown) => {
        this.signingIn = false;
        this.formError = getApiErrorMessage(err, 'Login failed, please try again');
      }
    });
  }
}
