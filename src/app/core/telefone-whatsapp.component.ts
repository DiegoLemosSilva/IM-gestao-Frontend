import { Component, computed, input } from '@angular/core';

/** Exibe o telefone como link que abre a conversa no WhatsApp (wa.me). */
@Component({
  selector: 'app-telefone-whatsapp',
  template: `
    @if (link(); as url) {
      <a [href]="url" target="_blank" rel="noopener noreferrer" title="Abrir conversa no WhatsApp">{{ telefone() }}</a>
    } @else {
      {{ telefone() }}
    }
  `,
})
export class TelefoneWhatsappComponent {
  readonly telefone = input.required<string>();

  readonly link = computed(() => {
    let digitos = this.telefone().replace(/\D/g, '');
    // Sem DDI (10 ou 11 dígitos, formato nacional): assume Brasil.
    if (digitos.length === 10 || digitos.length === 11) digitos = `55${digitos}`;
    return digitos.length >= 12 && digitos.length <= 15 ? `https://wa.me/${digitos}` : null;
  });
}
