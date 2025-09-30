import ServiceContext from "br.com.sankhya.ws.ServiceContext";

var startTime = new Date().getTime();

var baseurl = ServiceContext.getCurrent().httpRequest.localAddr;
var porta = ServiceContext.getCurrent().httpRequest.localPort;
var protocol = ServiceContext.getCurrent()
  .httpRequest.protocol.split("/")[0]
  .toLowerCase();
var localHost = protocol + "://" + baseurl + ":" + porta;
// calculate execution time
var endTime = new Date().getTime();
mensagem = `${localHost} elapsed: ${endTime - startTime}`;
