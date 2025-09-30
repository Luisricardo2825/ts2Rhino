import { String, System } from "@Java/java/lang";
import ServiceContext from "@Java/br/com/sankhya/ws/ServiceContext";
import { ArrayList } from "@Java/java/util";

import type {
  AcaoRotinaJava,
  ContextoAcao,
} from "@Java/br/com/sankhya/extensions/actionbutton/";
import type BigDecimal from "@Java/java/math/BigDecimal";

const eJava = (ctx: any) => {
  return Object.isJavaObject(ctx) ? "Sim" : "Não";
};

class Teste implements AcaoRotinaJava {
  doAction(ctx: ContextoAcao): void {
    const linhas = ctx.getLinhas();

    let msg = "";
    for (const linha of linhas) {
      msg += linha.getCampo("CODJAR") + " ";
    }
    mensagem += `\nMensagem: ${msg}\n  ContextoAcao é objeto java? ${eJava(
      ctx
    )} {} é java? ${eJava({})} ${System.currentTimeMillis()}`;
  }
}

const botao = () => {
  const test = new Teste();

  mensagem = "";

  const lista = new ArrayList();

  const t: Object = {};
  type JarData = {
    CODJAR: number;
    DESCRICAO: string;
  };
  lista.add({
    CODJAR: 1,
    DESCRICAO: "Jar 1",
  });
  lista.add({
    CODJAR: 2,
    DESCRICAO: "Jar 2",
  });
  lista.add({
    CODJAR: 3,
    DESCRICAO: "Jar 3",
  });

  Array.fromJava<JarData>(lista).forEach((item) => {
    mensagem += `${item.DESCRICAO} `;
  });
  contexto.getLinhas().forEach((linha) => {
    const codjar: BigDecimal | null = linha.getCampo("CODJAR");
    const descricao: string = linha.getCampo("DESCRICAO");

    const httpRequest = ServiceContext.getCurrent().getHttpRequest();
    var baseurl = httpRequest.getLocalAddr();
    var porta = httpRequest.getLocalPort();
    var protocol =
      httpRequest.getProtocol()?.split("/")[0]?.toLowerCase() ?? "http";
    var localHost = protocol + "://" + baseurl + ":" + porta;
    mensagem += `Mensagem: ${codjar?.longValue()} - ${descricao} ${System.currentTimeMillis()} ${localHost} ${linha
      .getClass()
      .getName()}\n `;
    const ext = descricao.split(".").pop();
    // linha.setCampo(
    //   "DESCRICAO",
    //   descricao.replaceAll(/[^a-zA-Z]/, "") + "." + ext
    // );
  });

  const className = "java.lang.String";

  try {
    const test = new String("Teste");

    mensagem += test;
  } catch (e) {
    mensagem += `Classe ${className} não encontrada ${e}`;
  }
  test.doAction(contexto);

  System.out.println(mensagem);
};

botao();
