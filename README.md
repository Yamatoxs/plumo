# Plumo

Controle financeiro pessoal em português, pensado primeiro para celular. O app não usa conta, servidor ou bibliotecas externas: os dados ficam no `localStorage` deste navegador e a interface funciona offline depois da primeira abertura.

## Abrir o app

Sirva esta pasta por HTTP local para habilitar a instalação e o service worker:

```powershell
python -m http.server 4173
```

Depois abra `http://localhost:4173` no navegador. O Plumo também pode ser hospedado como site estático em HTTPS. Abra Ajustes e escolha **Instalar Plumo**; no iPhone/iPad, use **Compartilhar → Adicionar à Tela de Início**.

## Dados

Na primeira abertura, o app cria lançamentos de exemplo para preencher os gráficos. **Limpar dados de exemplo** remove esses lançamentos e recorrências, preservando as categorias e os limites. Use **Exportar JSON** para guardar um backup completo; **Importar JSON** substitui os dados locais pelos dados do arquivo escolhido. O CSV contém todos os lançamentos.

O cadastro de uma recorrência com lançamento automático cria o gasto quando o app for aberto no mês, após o dia de vencimento. Como o app é offline e não usa notificações em segundo plano, ele não executa tarefas enquanto estiver fechado.

## Arquivos

- `index.html`, `styles.css`, `app.js`: interface e lógica do app.
- `manifest.webmanifest`, `sw.js`, `icon.*`: instalação e cache offline.
