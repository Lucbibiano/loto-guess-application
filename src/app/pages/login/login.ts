import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ApiService } from '../../services/api';

@Component({
  standalone: true,
  selector: 'app-login',
  imports: [CommonModule, FormsModule],
  templateUrl: './login.html',
})
export class LoginComponent implements OnInit {
  password = '';
  loading = false;
  error = '';

  constructor(private api: ApiService, private router: Router) {}

  ngOnInit() {
    if(localStorage && localStorage.getItem('lg_logged_in'))
    if (localStorage.getItem('lg_logged_in') === 'true') {
      this.router.navigate(['/recommendations']);
    }
  }

  tryLogin() {
    this.error = '';
    this.loading = true;
    this.api.login(this.password).subscribe({
      next: (res) => {
        if (res?.token) localStorage.setItem('lg_token', res.token);
        localStorage.setItem('lg_logged_in', 'true');
        this.router.navigate(['/recommendations']);
      },
      error: (err) => {
        this.error = err?.error?.message || err?.message || 'Falha ao autenticar';
        this.loading = false;
      },
      complete: () => (this.loading = false),
    });
  }
}
