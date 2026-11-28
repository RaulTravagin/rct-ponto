CREATE TABLE `colaboradores` (
	`id` int AUTO_INCREMENT NOT NULL,
	`nome` varchar(120) NOT NULL,
	`tipo` enum('colaborador','freelancer') NOT NULL DEFAULT 'colaborador',
	`telefone` varchar(32),
	`valorHoraCentavos` int NOT NULL DEFAULT 0,
	`ativo` boolean NOT NULL DEFAULT true,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `colaboradores_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `configuracoes` (
	`chave` varchar(64) NOT NULL,
	`valor` text NOT NULL,
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `configuracoes_chave` PRIMARY KEY(`chave`)
);
--> statement-breakpoint
CREATE TABLE `lancamentos` (
	`id` int AUTO_INCREMENT NOT NULL,
	`colaboradorId` int,
	`colaboradorNome` varchar(120) NOT NULL,
	`tipo` enum('ft','freelancer') NOT NULL,
	`postoId` int,
	`postoNome` varchar(120) NOT NULL,
	`data` date NOT NULL,
	`horaEntrada` varchar(5) NOT NULL,
	`horaSaida` varchar(5) NOT NULL,
	`intervaloMinutos` int NOT NULL DEFAULT 0,
	`minutosTrabalhados` int NOT NULL DEFAULT 0,
	`valorHoraCentavos` int NOT NULL DEFAULT 0,
	`valorTotalCentavos` int NOT NULL DEFAULT 0,
	`status` enum('pendente','pago') NOT NULL DEFAULT 'pendente',
	`observacao` text,
	`pagoEm` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `lancamentos_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `postos` (
	`id` int AUTO_INCREMENT NOT NULL,
	`nome` varchar(120) NOT NULL,
	`endereco` varchar(240),
	`ativo` boolean NOT NULL DEFAULT true,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `postos_id` PRIMARY KEY(`id`)
);
