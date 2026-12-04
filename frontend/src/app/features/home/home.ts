import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { HomeArt } from './home-art';

@Component({
  selector: 'app-home',
  imports: [RouterLink, HomeArt],
  templateUrl: './home.html',
  styleUrl: './home.css',
})
export class Home {}
