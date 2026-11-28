import { Injectable, inject, signal } from '@angular/core';
import { Auth, signInWithEmailAndPassword, signOut, user, getAuth, authState } from '@angular/fire/auth';
import { Router } from '@angular/router';
import { of, switchMap } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private auth = inject(Auth);
  private router = inject(Router);
  user$ = user(this.auth);

  public isLoggedIn = signal(this.user$ !== null);

  constructor() {
    authState(this.auth)
      .pipe(
        switchMap((user) => {
          if (user) {
            // Gebruiker is ingelogd (of hersteld na F5)! Haal nu de data op.
            console.log('Gebruiker is ingelogd');
            this.isLoggedIn.set(true);
          } else {
            console.log('Niet ingelogd, reset de data');
            this.isLoggedIn.set(false);
          }
          return of(null);
        }),
        // takeUntilDestroyed(this.destroyRef4),
      )
      .subscribe();
  }

  login(email: string, password: string) {
    return signInWithEmailAndPassword(this.auth, email, password).then((result) => {
      // this.isLoggedIn.set(true);
      this.router.navigate(['home']);
      console.log('logged in');
    });
  }

  logoff() {
    console.log('isLoggedIn in logoff(): ' + this.isLoggedIn());
    // this.isLoggedIn.set(false);
    console.log('isLoggedIn in logoff(): ' + this.isLoggedIn());

    if (this.auth.currentUser) {
      signOut(this.auth);
    }
  }
}
