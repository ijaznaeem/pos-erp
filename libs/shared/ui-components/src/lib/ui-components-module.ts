import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { Header } from './header';
import { Sidebar } from './sidebar';
import { Footer } from './footer';
import { Layout } from './layout';

@NgModule({
  imports: [CommonModule, RouterModule],
  declarations: [Header, Sidebar, Footer, Layout],
  exports: [Header, Sidebar, Footer, Layout],
})
export class UiComponentsModule {}

