# Changelog

Formato baseado em [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/) e [SemVer](https://semver.org/lang/pt-BR/).

## [1.10.0] - 2026-12-04

### Adicionado
- **⚡ Personagens híbridos.** 17 cards rendem 100% na posição primária e na secundária (em vez de 90% na secundária). A maioria tem OVR 88 ou menos, para não perderem valor: Vampira, Gambit, Tempestade, Rocket & Groot, Pantera Negra (T'Challa), Shuri (Pantera Negra), Senhor das Estrelas, Viúva Negra (Guerra Infinita e Ultron), Homem-Aranha (Andrew e Despertar Aranha), Jean Grey (Brand New Day), Namor, Duende Verde, Doutor Octopus, Nebulosa e Surfista Prateada. Selo ⚡ HÍBRIDO no card, encaixe "100% Híbrido" na vaga e filtro ⚡ Híbridos no Catálogo.
- **Nebulosa** no Ultimato (OVR 82, OFE/EST, híbrida). São 94 personagens.
- **7 combos novos (30 no total):** Novos Vingadores (Capitão Steve, Viúva Negra, Visão, Wanda, Sam Wilson e Máquina de Combate, com níveis de 3 a 6 membros), Filhas de Thanos (Nebulosa + Gamora), Rhodey e Tony (Máquina de Combate + Homem de Ferro), Na Sua Esquerda (Capitão América Steve + Sam Wilson, Falcão ou Capitão), Simbiontes (Venom + Carnificina, OFE +6), Mente e Máquina (Visão + Ultron, EST +6) e Tony e Pepper (Homem de Ferro + Resgate).

### Alterado
- **Copa do Multiverso com rodadas automáticas e em sincronia.** Não há mais botão para iniciar confronto: depois de 6 s vendo o chaveamento, a rodada inteira começa de uma vez. Cada jogador vai direto para o próprio confronto ao vivo (quem já foi eliminado assiste a um confronto com jogador humano e pode trocar). Quando a rodada termina, todos veem os resultados dos outros confrontos, e a próxima rodada começa sozinha 12 s depois. Confrontos só de bots acontecem junto com a rodada, sem resultado selado.
- **Batalhas da Copa mais lentas e com velocidade ajustável:** no lobby, o dono da sala escolhe entre ▶️ Normal (6 s de análise antes do 1º ato e 4,5 s entre os atos; antes eram 3 s e 2,5 s) e 🐢 Lenta (9 s e 7 s).
- **Fontes mais legíveis:** Exo 2 nos títulos e números (no lugar da Orbitron) e Barlow Semi Condensed nos nomes dos personagens (no lugar da Rajdhani), com números de largura fixa.
- Viúva Negra (Guerra Infinita): OVR 80 (77/83/85). Viúva Negra (Ultron): OVR 80 (77/82/85).
- Surfista Prateada: OVR 93 (96/87/94), híbrida OFE/SUP.

### Observação
- Na Copa online, todos na sala precisam estar na v1.10.0 (recarregar a página). O `firestore.rules` não mudou.

## [1.9.0] - 2026-12-02

### Adicionado
- **🌐 Duelo Online 1v1** no lugar do "Desafiar Esquadrão de Amigo" (código MRV2). Um jogador cria o duelo (código `DL-0000` ou link `?duel=`), o amigo entra, os dois marcam Pronto e fazem o draft, cada um no seu aparelho. Um card escolhido pelo rival fica bloqueado para o outro. No pré-duelo cada um marca o próprio Pronto e os dois assistem ao **mesmo duelo**, ato por ato (o convidado vê o próprio time do lado 1). No final dá para pedir **revanche** na mesma sala.
- **🔁 Draft alternado** no 1v1 local e no Duelo Online: os jogadores alternam a vez (J1, J2, J1...), cada um gira a própria roleta e escolhe 1 de 3, enquanto o rival vê o time sendo montado. Cada jogador mantém os próprios 2 rerolls. No local dá para escolher entre alternado e "um time de cada vez"; no online, o dono da sala escolhe entre alternado (padrão) e simultâneo.
- **13 personagens novos (93 no total).**
  - X-Men Clássicos: Vampira (86), Gambit (83), Fera (82) e Colossus (83).
  - Era de Ultron: Nick Fury (Helicarrier, 80), Falcão (Sam Wilson, 79) e Máquina de Combate (Mk II, 79).
  - Doomsday: Shuri (Pantera Negra, 88) e os Thunderbolts* Soldado Invernal (84), Agente Americano (81), Fantasma (80) e Guardião Vermelho (80).
  - Saga do Multiverso: Surfista Prateada (Shalla-Bal, 91), com a tag Quarteto Fantástico.
- **Combo Vampira e Gambit** e o combo **X-Men Clássicos** ampliado para 9 membros, com um nível novo de 5 membros.
- **Combo Thunderbolts\*** (Yelena, Soldado Invernal, Agente Americano, Fantasma, Guardião Vermelho e Sentinela), com níveis de 2 a 6 membros. São 23 combos.
- O Falcão (Sam Wilson) da Era de Ultron e o Capitão América (Sam) do Doomsday são o mesmo herói: não podem estar no mesmo time.
- A Shuri Pantera Negra conta no combo **Mentes de Wakanda** (o combo conta a heroína, qualquer versão).

### Alterado
- Tocha Humana e Coisa passaram da Saga do Multiverso para o **Doomsday (2026)**, junto com Reed e Sue.
- O Espetacular Homem-Aranha (Andrew): principal EST / secundária SUP, OVR 85 (81/87/85).
- Homem-Aranha (Tobey): OVR 85 (84/79/89).
- Homem-Aranha (Despertar Aranha): principal OFE / secundária EST, OVR 87 (89/86/84).
- Os contadores de personagens e combos no topo e no catálogo agora são automáticos.

### Observação
- **Publique o `firestore.rules` novo** no console do Firebase: ele libera as salas de duelo (`duels/DL-0000`), incluindo os campos `style` e `turn` do draft alternado. Sem isso o Duelo Online mostra um aviso de regras desatualizadas. As salas da Copa não mudaram.
- Links antigos `?challenge=MRV2-...` continuam abrindo o desafio contra o time do amigo.

## [1.8.0] - 2026-12-02

### Adicionado
- **29 personagens novos (80 no total).** 4 entram em Guerra Infinita (Senhor das Estrelas, Gamora, Drax e Mantis) e 25 na nova obra da roleta, **🌀 Saga do Multiverso**. Cada card da Saga mostra o filme de origem como tag (Multiverso da Loucura, Deadpool & Wolverine, Quarteto Fantástico, Quantumania, Wakanda para Sempre, Sem Volta p/ Casa, Venom, Brand New Day etc.).
- **21 combos entre personagens.** Times com personagens que lutaram juntos ganham bônus nos cards do combo e/ou no total do time, com teto de +4 por card e +12 por atributo. Os combos contam o herói, não a versão. Combos de trio também ativam um nível menor com 2 de 3 cards.
- **Draft de combos.** Quando você já tem um membro de um combo, os parceiros aparecem 3x mais entre as 3 opções (9x com 2 ou mais membros). Os cards mostram os combos de que fazem parte e destacam quando ativam ou sobem o nível de um combo.
- **Painel de combos.** No draft aparecem os combos ativos e as sugestões do que falta; no pré-duelo, os combos ativos de cada lado e o bônus total. Os cards do time mostram o bônus de combo (🔗+N).
- Aba **🔗 Combos** no Catálogo, com os membros e os níveis de cada combo, e filtro da Saga do Multiverso.
- A IA monta times considerando os combos e não repete versões do mesmo herói.

### Alterado
- Feiticeira Escarlate (Fúria) passou de OVR 94 para 92 (96/74/84); a nova Feiticeira Escarlate (Darkhold) é a versão mais forte (OVR 94, 97/78/87).
- Drax com OVR e suporte maiores do que a proposta inicial (OVR 79, 87/77/84). Homem-Formiga (Quantumania) e Vespa com OVR 78.

### Observação
- Na Copa online, todos na sala precisam estar na v1.8.0 (recarregar a página), porque os combos mudam o resultado das batalhas. O `firestore.rules` não mudou.

## [1.7.0] - 2026-12-01

### Adicionado
- O chaveamento da Copa agora é sorteado aleatoriamente (antes seguia a ordem das vagas, então os jogadores se enfrentavam logo na primeira rodada). Todos os aparelhos chegam à mesma ordem.
- Nova interface do chaveamento estilo arcade: árvore com linhas ligando os confrontos, "VS" entre os times, brilho neon no confronto ao vivo, rodadas futuras já visíveis ("A definir") e o troféu do campeão no final.

## [1.6.1] - 2026-12-01

### Corrigido
- "Jogar novamente" na Copa: o jogador que não era o dono continuava com o time antigo (7/7) e não conseguia draftar de novo. Agora o time zera para todos.
- O aviso "Zebra!" aparecia sempre que o time com menos pontos vencia o ato, mesmo em atos 48% x 52%. Agora só aparece quando o vencedor tinha menos de 25% de chance.

### Alterado
- Probabilidade calibrada: a escala dos atos passou de 25 para 20, então o time melhor no papel vence um pouco mais vezes (mediana do favorito: 68% → 72%).

## [1.6.0] - 2026-12-01

### Adicionado
- Só o dono da sala inicia o draft da Copa (botão "Iniciar"); os demais veem "Só o dono da sala inicia o draft". Se o dono sair da vaga, o primeiro jogador assume.
- O jogo guarda a identidade do jogador na aba: recarregar a página não faz perder a vaga nem o posto de dono ao voltar para a sala.
- Botão "Jogar novamente": na Copa, o dono reinicia a mesma sala (jogadores mantidos, vagas de bots reabertas); nos modos solo, local e desafio, reinicia o draft direto.

### Corrigido
- A tela piscava para todos quando alguém mudava o nome ou fazia o draft. Agora o jogo só redesenha quando algo muda de verdade, não repete a animação de entrada e não tira o foco de quem está digitando.

### Alterado
- Removido o início automático do draft quando todos ficam prontos.

## [1.5.0] - 2026-11-30

### Adicionado
- Duelo por probabilidade: cada ato agora é sorteado, com chance baseada na diferença entre os esquadrões. O favorito vence mais vezes, mas zebras acontecem (🦓).
- A barra de % de vitória passou a mostrar a chance real de vencer o duelo (calculada com as mesmas probabilidades do sorteio). O pré-duelo também mostra a chance de cada ato.
- Cada ato mostra a chance de cada lado e avisa quando a zebra acontece.
- Opção de tempo por escolha no draft da Copa: 20 s, 30 s ou ilimitado (o dono da sala escolhe no lobby).
- Reroll no draft da Copa reinicia o tempo da escolha.
- Confrontos só de bots na Copa são resolvidos na hora, sem logs. O resultado aparece "selado" e cada jogador revela no próprio aparelho (evita spoiler). Também há o botão "Revelar resultados dos bots".
- `firestore.rules` aceita os campos `settings` e `hostId`. **Publique as regras novas no console do Firebase.**

### Alterado
- Não existe mais Morte Súbita: como os pontos somam 9 e os atos nunca empatam, sempre há vencedor.
- As batalhas da Copa guardam uma semente no confronto, para todos na sala verem exatamente a mesma batalha.

## [1.4.0] - 2026-11-27

### Adicionado
- Copa do Multiverso: o lobby só inicia os drafts quando não há vagas abertas e todos os jogadores marcaram Pronto; com tudo pronto, os drafts começam sozinhos em 3 s.
- Timer de 20 s por escolha no draft do mata-mata (verde → amarelo → vermelho). Se o tempo acabar, o jogo sorteia a obra e escala o melhor card na melhor vaga.
- Batalhas ao vivo no chaveamento: análise pré-duelo (3 s) e um ato a cada 2,5 s, com os mesmos logs do 1v1. Todos na sala veem o confronto automaticamente; dá para rever depois.
- O vencedor e a próxima fase só aparecem quando a batalha termina de passar.

### Corrigido
- O chaveamento não sincronizava online (o Firestore não aceita listas dentro de listas): agora as rodadas são salvas como objetos.
- Picks recém-feitos não são mais apagados por uma atualização atrasada da sala.
- Nomes de jogadores sem caracteres especiais (proteção contra injeção de HTML).

## [1.3.1] - 2026-11-27

### Corrigido
- Arte em pixel art aparece mais para cima nos cards quadrados do time, fora da área dos textos.
- A citação de feito do personagem aparece só uma vez por duelo, sem repetir em todos os atos.
- "diferença de só X pontos" só usa "só" quando a diferença é pequena.

## [1.3.0] - 2026-11-27

### Adicionado
- Artes dos cards em pixel art: símbolo genérico por personagem, moldura hexagonal, brilho e grade nas cores do card (`assets/js/pixel-art.js`).
- Narrador dos logs (`assets/js/narrador.js`): pré-duelo com vantagens por atributo, ponto-chave, destaques, encaixe e alerta de 7 a 0; atos com textos que variam conforme a margem (apertado, sólido, domínio).

### Segurança
- Nomes de jogadores escapados nos novos logs (evita injeção de HTML vinda das salas online).

## [1.2.0] - 2026-11-27

### Adicionado
- Salas online em tempo real usando o Firebase `arena-multiverso-7a0` (login anônimo + Firestore em São Paulo).
- `firestore.rules` com as regras de segurança publicadas (somente salas do mata-mata; resto bloqueado).

## [1.1.0] - 2026-11-27

### Alterado
- Novo nome: **7 a 0: Arena Multiverso** (sem "Marvel" no título e nos textos do jogo).
- Cards usam somente as artes padrão geradas pelo jogo; todas as fotos externas foram removidas.
- Imagens personalizadas (Dev / Imagens) ficam apenas no navegador de cada jogador e não são mais enviadas ao servidor.

## [1.0.0] - 2026-11-27

### Adicionado
- Nome oficial **7 a 0: Arena do Multiverso**.
- 51 cards com imagens de 5 obras (Guerra Infinita, Ultimato, Era de Ultron, X-Men, Doomsday).
- Roleta de filme/série (~1,5 s) com destaque da obra sorteada.
- Tela de pré-duelo com barra de % de vitória, análise de favoritismo e botões de Pronto.
- Botão **Convidar Amigos** com links diretos (`?room=` e `?challenge=`).
- Copa do Multiverso (4 ou 8 times) com lobby, formação, pronto e drafts simultâneos.
- Bloqueio de cards já escolhidos por outros players e de versões repetidas no mesmo time.
- Times completos na tela de vitória/derrota.
- Hook opcional `firebase-config.js` para ativar as salas online fora do ambiente de preview.

### Corrigido
- Bots preenchendo a vaga do jogador no mata-mata.
- Erros de sintaxe (`renderFallbackSvg`, bloco `try` do cache de imagens).
