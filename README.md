# Projeto Integrador — Sistema Distribuído de Pedidos (Parte 3)

## Requisitos
- Node.js 18 ou superior
- npm
- Docker Desktop com Docker Compose
- Thunder Client (extensão do VS Code, para realizar os testes)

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

O PostgreSQL ficará disponível na porta **5433 do computador**, direcionada para a porta **5432 do container Docker**.

Crie os dois bancos lógicos:

```bash
docker exec -it webservices-postgres psql -U postgres -c "CREATE DATABASE catalogo_db;"
docker exec -it webservices-postgres psql -U postgres -c "CREATE DATABASE pedidos_db;"
```

Se aparecer a mensagem `database already exists`, os bancos já foram criados e podem ser usados.

Para verificar se o container está funcionando:

```bash
docker ps
```

O container `webservices-postgres` deve aparecer com o status `Up`.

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
DATABASE_URL="postgresql://postgres:postgres@localhost:5433/catalogo_db"
```

Repita em `pedidos-service`. O arquivo `pedidos-service/.env` deve conter:

```env
PORT=3000
CATALOG_URL=http://localhost:3001
DATABASE_URL="postgresql://postgres:postgres@localhost:5433/pedidos_db"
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

Antes de iniciar, verifique se o Docker Desktop está aberto e se o container PostgreSQL está funcionando.

Abra dois terminais diferentes.

**Terminal 1 — Catálogo:**

No CMD do Windows:

```cmd
cd catalogo-service
set DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:5433/catalogo_db
npm run dev
```

**Terminal 2 — Pedidos:**

No CMD do Windows:

```cmd
cd pedidos-service
set DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:5433/pedidos_db
npm run dev
```

O Catálogo fica em `http://localhost:3001` e Pedidos em `http://localhost:3000`.

Os dois serviços e o PostgreSQL precisam permanecer ligados durante os testes.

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
{
  "quantidade": 2
}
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

Para testar a aplicação pelo VS Code:

1. Abra o VS Code.
2. Instale a extensão **Thunder Client**, caso ainda não esteja instalada.
3. Abra a opção Thunder Client na barra lateral.
4. Clique em **New Request**.
5. Escolha o método HTTP (GET ou POST).
6. Informe a URL da requisição.
7. Para requisições POST, abra a aba **Body**, selecione **JSON** e informe os dados.
8. Clique em **Send** para executar o teste.

Nas requisições POST, utilize o cabeçalho:

```text
Content-Type: application/json
```

### Testes do Catálogo

**1. Listar produtos**

- Método: GET
- URL: `http://localhost:3001/produtos`
- Esperado: 200 OK e uma lista de produtos.

**2. Cadastrar produto**

- Método: POST
- URL: `http://localhost:3001/produtos`
- Body:

```json
{
  "nome": "Notebook",
  "preco": 2500,
  "estoque": 10
}
```

- Esperado: 201 Created e os dados do produto cadastrado.

Anote o ID retornado, pois ele será utilizado nos próximos testes.

**3. Buscar produto por ID**

- Método: GET
- URL: `http://localhost:3001/produtos/1`
- Esperado: 200 OK e os dados do produto.

Substitua `1` pelo ID retornado no cadastro.

**4. Reservar estoque**

- Método: POST
- URL: `http://localhost:3001/produtos/1/reservas`
- Body:

```json
{
  "quantidade": 2
}
```

- Esperado: 200 OK, com a quantidade reservada, o preço unitário e o estoque restante.

### Testes de Pedidos

**5. Criar pedido**

- Método: POST
- URL: `http://localhost:3000/pedidos`
- Body:

```json
{
  "produtoId": 1,
  "quantidade": 2,
  "clienteEmail": "cliente@email.com"
}
```

- Esperado: 201 Created e os dados do pedido.

O produto informado precisa existir e ter estoque disponível. O ID deve ser o mesmo obtido no cadastro do Catálogo.

**6. Listar pedidos**

- Método: GET
- URL: `http://localhost:3000/pedidos`
- Esperado: 200 OK e a lista de pedidos cadastrados.

**7. Buscar pedido por ID**

- Método: GET
- URL: `http://localhost:3000/pedidos/1`
- Esperado: 200 OK e os dados do pedido.

Substitua `1` pelo ID retornado na criação do pedido.

### Testes de validação e erros

**8. Estoque insuficiente**

Tente reservar uma quantidade maior que o estoque disponível.

- Esperado: 409 Conflict.
- O sistema deve informar `ESTOQUE_INSUFICIENTE`.

**9. Produto inexistente**

Crie um pedido utilizando:

```json
{
  "produtoId": 999,
  "quantidade": 1,
  "clienteEmail": "cliente@email.com"
}
```

- Esperado: 404 Not Found.
- O pedido não deve ser cadastrado.

**10. Persistência dos dados**

1. Cadastre um produto.
2. Reinicie o serviço Catálogo.
3. Faça `GET /produtos` e confira se o produto continua existindo.
4. Crie um pedido.
5. Reinicie o serviço Pedidos.
6. Faça `GET /pedidos` e confira se o pedido continua existindo.

Os dados devem permanecer salvos no PostgreSQL mesmo depois que os serviços forem reiniciados.

## 7. Observações sobre portas e erros de conexão do PostgreSQL

Durante a configuração do projeto, foi identificado um conflito com a porta padrão `5432`.

O PostgreSQL instalado diretamente no Windows já estava utilizando essa porta. Por isso, o PostgreSQL executado pelo Docker foi configurado para utilizar a porta `5433` no computador, mantendo a porta interna `5432` do container.

No arquivo `compose.yml`, a configuração utilizada é:

```yaml
ports:
  - "5433:5432"
```

Por esse motivo, as URLs de conexão dos dois serviços precisam utilizar a porta `5433`:

```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5433/catalogo_db"
```

```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5433/pedidos_db"
```

### Erro: Prisma P1017 — Server has closed the connection

Esse erro pode ocorrer quando o Prisma tenta acessar o banco por uma porta incorreta ou quando a conexão com o PostgreSQL é encerrada.

Uma situação identificada durante a configuração foi a existência de uma variável de ambiente `DATABASE_URL` no Windows, apontando para a porta antiga `5432`.

Como variáveis de ambiente já definidas no sistema podem ter prioridade sobre os valores do arquivo `.env`, foi necessário definir a conexão correta diretamente no CMD antes de iniciar cada serviço.

Para o Catálogo:

```cmd
set DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:5433/catalogo_db
```

Para Pedidos:

```cmd
set DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:5433/pedidos_db
```

Para conferir o valor configurado:

```cmd
echo %DATABASE_URL%
```

**Importante:** o comando `set` vale somente para a janela atual do CMD. Se abrir outra janela ou reiniciar o terminal, será necessário executar o comando novamente.

### Verificar se o PostgreSQL está funcionando

Execute:

```cmd
docker ps
```

Se o container não estiver ativo, inicie-o na raiz do projeto:

```cmd
docker compose up -d
```

Para testar a conexão com o banco do Catálogo:

```cmd
docker run --rm -e PGPASSWORD=postgres postgres:18 psql -h host.docker.internal -p 5433 -U postgres -d catalogo_db -c "SELECT 1;"
```

Para testar o banco de Pedidos:

```cmd
docker run --rm -e PGPASSWORD=postgres postgres:18 psql -h host.docker.internal -p 5433 -U postgres -d pedidos_db -c "SELECT 1;"
```

Se a conexão estiver funcionando, o comando retornará o resultado `1 (1 row)`.

Caso ocorra erro de conexão:

1. Verifique se o Docker Desktop está aberto.
2. Confira se o container `webservices-postgres` está ativo.
3. Confira se a porta publicada é `5433:5432`.
4. Confira se a variável `DATABASE_URL` aponta para a porta `5433`.
5. Reinicie o serviço após corrigir a variável.

## 8. Prisma Studio

Para visualizar os registros, execute dentro do serviço desejado:

```bash
npx prisma studio
```

No Catálogo, confira os registros de `Produto`. Em Pedidos, confira `produtoId`, `quantidade`, `clienteEmail`, `precoUnitario`, `total`, `status` e `criadoEm`.

### Configuração das variáveis de ambiente

Cada serviço possui um arquivo `.env.example` com as variáveis necessárias para execução.

Antes de iniciar os serviços, crie uma cópia desse arquivo com o nome `.env`:

**Catálogo:**
```cmd
cd catalogo-service
copy .env.example .env
```

**Pedidos:**
```cmd
cd pedidos-service
copy .env.example .env
```

Depois, confira e ajuste os valores de `DATABASE_URL`, caso necessário.

> Os arquivos `.env` não devem ser enviados ao GitHub. Utilize os arquivos `.env.example` para documentar as configurações necessárias.

## 9. Organização do código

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

## 10. Regras atendidas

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
