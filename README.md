# Projeto Integrador — Sistema Distribuído de Pedidos (Parte 3)

## Requisitos
- Node.js 18 ou superior
- npm
- Docker Desktop com Docker Compose

## Estrutura
```text
ProjetoWebService-main/
├── catalogo-service/       # Catálogo, estoque e banco catalogo_db
├── pedidos-service/        # Pedidos e banco pedidos_db
├── notificacoes-service/   # Estrutura inicial para a Parte 4
└── compose.yml             # PostgreSQL
```

## 1. Subir o PostgreSQL

Na raiz do projeto, execute:

```bash
docker compose up -d
```

O PostgreSQL ficará disponível na porta `5432`.

Crie os dois bancos lógicos:

```bash
docker exec -it webservices-postgres psql -U postgres -c "CREATE DATABASE catalogo_db;"
docker exec -it webservices-postgres psql -U postgres -c "CREATE DATABASE pedidos_db;"
```

Se aparecer a mensagem `database already exists`, os bancos já foram criados e podem ser usados.

## 2. Configurar as variáveis de ambiente

Dentro de `catalogo-service`, copie `.env.example` para `.env`.

No PowerShell:

```powershell
Copy-Item .env.example .env
```

No Git Bash/Linux/macOS:

```bash
cp .env.example .env
```

O arquivo `catalogo-service/.env` deve conter:

```env
PORT=3001
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/catalogo_db"
```

Repita em `pedidos-service`. O arquivo `pedidos-service/.env` deve conter:

```env
PORT=3000
CATALOG_URL=http://localhost:3001
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/pedidos_db"
```

Os arquivos `.env` reais não devem ser enviados ao Git. Os arquivos `.env.example` devem ser versionados.

## 3. Instalar dependências e preparar o Prisma

Execute os comandos dentro de cada serviço, primeiro em `catalogo-service` e depois em `pedidos-service`:

```bash
npm install
npx prisma generate
npx prisma migrate deploy
```

As migrations iniciais já estão versionadas em `prisma/migrations/`. Elas criam a tabela `Produto` no `catalogo_db` e a tabela `Pedido` no `pedidos_db`.

Para criar uma nova migration depois de alterar um schema, use:

```bash
npx prisma migrate dev --name nome_da_mudanca
npx prisma generate
```

## 4. Iniciar os serviços

Abra dois terminais diferentes.

Terminal 1:

```bash
cd catalogo-service
npm run dev
```

Terminal 2:

```bash
cd pedidos-service
npm run dev
```

O Catálogo fica em `http://localhost:3001` e Pedidos em `http://localhost:3000`. Os dois serviços e o PostgreSQL precisam permanecer ligados.

## 5. Endpoints

### Catálogo/Estoque

| Método | Rota | Descrição |
|---|---|---|
| GET | `/produtos` | Lista produtos |
| GET | `/produtos/:id` | Busca produto |
| POST | `/produtos` | Cadastra produto |
| POST | `/produtos/:id/reservas` | Reserva estoque e devolve preço unitário |

Exemplo de cadastro:

`POST http://localhost:3001/produtos`

```json
{
  "nome": "Mouse",
  "preco": 50,
  "estoque": 8
}
```

Exemplo de reserva:

`POST http://localhost:3001/produtos/1/reservas`

```json
{ "quantidade": 2 }
```

Resposta 200:

```json
{
  "produtoId": 1,
  "reservado": 2,
  "precoUnitario": 50,
  "estoqueRestante": 6
}
```

### Pedidos

| Método | Rota | Descrição |
|---|---|---|
| POST | `/pedidos` | Cria pedido após reservar estoque |
| GET | `/pedidos` | Lista pedidos |
| GET | `/pedidos/:id` | Busca pedido por ID |

Exemplo:

`POST http://localhost:3000/pedidos`

```json
{
  "produtoId": 1,
  "quantidade": 2,
  "clienteEmail": "aluno@estudante.ifms.edu.br"
}
```

O cliente não envia preço nem total. Pedidos usa `precoUnitario` devolvido pelo Catálogo e calcula `total = precoUnitario * quantidade`.

## 6. Testes no Thunder Client

Execute nesta ordem:

1. `POST /produtos` com os dados válidos — esperado 201 e registro no `catalogo_db`.
2. Reinicie o Catálogo e faça `GET /produtos` — o produto deve continuar existindo.
3. `POST /pedidos` com o JSON válido — esperado 201 e registro no `pedidos_db`.
4. Reinicie Pedidos e faça `GET /pedidos` — o pedido deve continuar existindo.
5. Faça uma reserva acima do estoque — esperado 409 e nenhum pedido novo.
6. Use `produtoId: 999` em um pedido — esperado 404 e nenhum pedido novo.
7. Pare o PostgreSQL e faça uma requisição — a API deve apresentar erro controlado, sem stack trace no cliente.
8. Reative o PostgreSQL e repita o fluxo — deve voltar a funcionar.

## 7. Prisma Studio

Para visualizar os registros, execute dentro do serviço desejado:

```bash
npx prisma studio
```

No Catálogo, confira os registros de `Produto`. Em Pedidos, confira `produtoId`, `quantidade`, `clienteEmail`, `precoUnitario`, `total`, `status` e `criadoEm`.

## 8. Organização do código

- `prisma/schema.prisma`: modelo de dados de cada serviço.
- `prisma/migrations/`: histórico versionado das alterações no banco.
- `src/lib/prisma.ts`: conexão do Prisma Client com PostgreSQL.
- `catalogo-service/src/repositories/produtos.repository.ts`: operações de persistência dos produtos.
- `pedidos-service/src/data/pedidos.ts`: operações de persistência dos pedidos.
- `pedidos-service/src/clients/catalogo.client.ts`: chamada HTTP e tradução dos erros do Catálogo.
- `pedidos-service/src/services/pedidos.service.ts`: validação, reserva, cálculo e criação do pedido.
- `pedidos-service/src/controllers/pedidos.controller.ts`: recebe as requisições e envia as respostas.
- `pedidos-service/src/routes/pedidos.routes.ts`: registra as rotas.
- `pedidos-service/src/server.ts`: configura e inicia o serviço de Pedidos.

## 9. Regras atendidas

- Catálogo é dono de produtos, preços e estoque.
- Pedidos é dono dos pedidos confirmados.
- Cada serviço usa seu próprio banco lógico e sua própria `DATABASE_URL`.
- `produtoId` em Pedido é uma referência do domínio, não uma foreign key para o banco do Catálogo.
- O pedido só é persistido depois que o Catálogo confirma a reserva.
- Os contratos REST da Parte 2 são mantidos.
- Produtos e Pedidos são persistidos no PostgreSQL, não em arrays em memória.
- `.env` real e `node_modules` não devem ser enviados ao Git.

## Commit sugerido

```bash
git add .
git commit -m "Parte 3 - persistência com PostgreSQL e Prisma"
```
