import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SiteHeaderComponent } from '../site-header/site-header';

@Component({
  imports: [RouterLink, SiteHeaderComponent],
  selector: 'app-no-encontrado',
  templateUrl: './no-encontrado.html',
  styleUrl: './no-encontrado.css',
})
export class NoEncontradoPage {}
