# Plumo

Controle financeiro pessoal em português, pensado primeiro para celular. O app não usa conta, servidor ou bibliotecas externas: os dados ficam no `localStorage` deste navegador e a interface funciona offline depois da primeira abertura.

## Abrir o app

Sirva esta pasta por HTTP local para habilitar a instalação e o service worker:

```powershell
python -m http.server 4173
```

Depois abra `http://localhost:4173` no navegador. O Plumo também pode ser hospedado como site estático em HTTPS. Abra Ajustes e escolha **Instalar Plumo**; no iPhone/iPad, use **Compartilhar → Adicionar à Tela de Início**.

## Dados

O app começa vazio: não cria lançamentos, limites ou gastos recorrentes de demonstração. As categorias padrão ficam disponíveis com limites zerados, e você pode alterá-las ou criar as suas em Ajustes. Os dados ficam no `localStorage` do navegador e continuam após fechar ou atualizar a página. Use **Exportar JSON** para guardar um backup completo; **Importar JSON** substitui os dados locais pelos dados do arquivo escolhido. O CSV contém todos os lançamentos.

Ao atualizar uma instalação antiga do Plumo, os lançamentos e recorrências marcados como demonstração são removidos. Lançamentos reais, categorias personalizadas e limites que você configurou são preservados.

O cadastro de uma recorrência com lançamento automático cria o gasto quando o app for aberto no mês, após o dia de vencimento. Como o app é offline e não usa notificações em segundo plano, ele não executa tarefas enquanto estiver fechado.

## Arquivos

- `index.html`, `styles.css`, `app.js`: interface e lógica do app.
- `manifest.webmanifest`, `sw.js`, `icon.*`: instalação e cache offline.
