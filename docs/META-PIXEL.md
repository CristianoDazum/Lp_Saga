# Meta Pixel e aviso de cookies — homologação local

Pixel **1452823256403698**, evento **PageView**, exclusivamente na branch
`brandboard`. A produção e o checkout separado da `main` não são alterados.

## Aviso aprovado para implementação

Texto exato: “Este site utiliza cookies para melhorar sua experiência de navegação.”

Somente dois botões: **Aceitar** e **Rejeitar**. Não há personalização nem painel
adicional. O controle **Preferências de cookies** no rodapé reabre o mesmo aviso.
Os cookies necessários e o funcionamento da LP não são desabilitados pela rejeição.

- Sem escolha válida: aviso visível após a hidratação; nenhum recurso da Meta é carregado.
- Aceitar: salva `granted`, esconde o aviso, carrega o SDK oficial assincronamente e envia um único PageView.
- Rejeitar: salva `denied`, esconde o aviso e não carrega o Pixel em novos acessos.
- Reabrir o aviso mantém a decisão vigente até clicar em Aceitar ou Rejeitar.
- Revogar pelo rodapé interrompe novos eventos e remove `_fbp` e `_fbc` acessíveis no domínio da LP, no caminho `/`.
- Reaceitar na mesma visualização não duplica PageView. Cada novo documento autorizado recebe um PageView.
- Uma mudança de escolha em outra aba da mesma origem é aplicada nesta aba pelo evento `storage`.

## Persistência

A preferência é salva no `localStorage` próprio da LP, chave
`saga:cookie-consent:v1`, com este formato:

```json
{ "version": 1, "marketing": "denied" }
```

Somente `granted` e `denied` com versão 1 são aceitos. Dados inválidos, versão
desconhecida ou preferência removida resultam em bloqueio e nova exibição do aviso.
A escolha permanece até o visitante alterá-la ou limpar o armazenamento do navegador;
não foi estabelecido um prazo automático de expiração.

Se o navegador bloquear o armazenamento, a escolha vale apenas no documento atual,
sem erro na LP; no acesso seguinte, o aviso reaparece. A preferência não é enviada
à Kiwify, que possui integração própria em outra origem.

A renderização inicial não mostra um aviso transitório para quem já tem uma escolha
salva: o servidor envia a região oculta e o cliente lê a preferência antes de exibi-la.
O Pixel também consulta a escolha antes de carregar, inicializar ou emitir eventos.

## Estrutura e acessibilidade

- `src/lib/cookie-consent.ts`: persistência versionada, notificações entre componentes e abas, abertura e foco.
- `src/components/cookie-notice.tsx`: região não modal, mensagem exata e dois botões.
- `src/components/cookie-preferences-link.tsx`: botão com aparência de link no rodapé.
- `src/lib/meta-pixel.ts`: fila oficial, consentimento, inicialização única e deduplicação.
- `src/components/meta-pixel.tsx`: sincronização com App Router e mudanças de consentimento.

O aviso usa as cores e a fonte existentes, com alvos de toque de pelo menos 44px.
Não prende o foco nem o rouba na primeira visita. Ao reabrir pelo rodapé, o foco vai
para o aviso e retorna ao controle ao decidir. Escape fecha uma reabertura quando
já existe escolha salva, sem mudá-la; na primeira visita, Escape não decide nada.
Uma reserva de espaço apenas enquanto o aviso está aberto permite alcançar o
rodapé sem que seus controles fiquem atrás da região fixa.

## Pixel

O SDK é `https://connect.facebook.net/en_US/fbevents.js`. A inicialização acontece
uma vez por documento. `autoConfig` fica desativado e `trackSingle` emite apenas
PageView para o ID aprovado. Não há Purchase, Lead, InitiateCheckout ou eventos de clique.
Não há rastreamento por `noscript`.

Pathname e query identificam a visualização. Âncoras e renderizações repetidas não
geram novos eventos. O callback do SDK relê a preferência, impedindo PageView
atrasado após revogação. Não são acumuladas visualizações recusadas para envio posterior.

O SDK já baixado pode continuar em memória após rejeição, sob `consent/revoke`;
isso não pode desfazer requisições enviadas antes da revogação, nem apagar cookies
de terceiros ou HttpOnly. O próximo documento rejeitado não carrega o SDK.

A ponte técnica permanece disponível para diagnóstico, mas o fluxo normal é o aviso:

```js
window.sagaMarketingConsent?.get();
window.sagaMarketingConsent?.set("denied");
```

Não inserir chamadas automáticas a `set("granted")` fora de uma decisão explícita
ou da restauração da preferência versionada.

## Testes locais

```powershell
npm run build
npm run lint
npm run typecheck
npm run test:e2e -- tests/landing.spec.ts --workers=1
npm run test:e2e -- tests/meta-pixel.spec.ts --project=desktop-1440 --workers=1
npm run test:e2e -- tests/cookie-consent.spec.ts --workers=1
```

Os testes interceptam as requisições da Meta e simulam seu SDK, sem emitir eventos
reais à conta de anúncios. Verificam aceite, rejeição, persistência, alteração pelo
rodapé, sincronização entre abas, dados inválidos, teclado, contraste e deduplicação.

## Homologação manual

1. Em uma sessão limpa, abrir a LP: aviso com o texto exato e somente dois botões.
   No Network, não deve haver requisições para a Meta.
2. Rejeitar e recarregar: sem aviso e sem Pixel. Reabrir pelo rodapé e aceitar:
   SDK carregado uma vez e um PageView.
3. Recarregar após aceite: aviso permanece oculto e há um PageView para o novo acesso.
4. Reabrir e rejeitar: novos eventos param. Repetir em outra aba para verificar a sincronização.
5. Conferir desktop e mobile, foco e ausência de rolagem horizontal.

Um aceite manual pode enviar um evento real ao Pixel. No Meta Pixel Helper (ou
Meta Ads Data Advisor), conferir o ID **1452823256403698** e um PageView. No
Gerenciador de Eventos, escolher a fonte correta, abrir **Eventos de teste** e
repetir o fluxo com autorização de marketing. A recepção real na conta da Meta
não é comprovada pelas simulações automatizadas.

## Referências oficiais

- [Consentimento da Meta](https://developers.facebook.com/documentation/meta-pixel/implementation/gdpr/).
- [Bootstrap, modo manual e trackSingle](https://developers.facebook.com/documentation/meta-pixel/advanced/).

Nenhum commit, push, merge ou deploy faz parte desta implementação local.
