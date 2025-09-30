import ServiceContext from "@Java/br/com/sankhya/ws/ServiceContext";
import JsonObject from "@Java/com/google/gson/JsonObject";
import { String, System } from "@Java/java/lang/";
import Files from "@Java/java/nio/file/Files";
import Paths from "@Java/java/nio/file/Paths";
import Arrays from "@Java/java/util/Arrays";
import Collections from "@Java/java/util/Collections";
import Collectors from "@Java/java/util/stream/Collectors";

let values = new JsonObject();
let res = new JsonObject();

let path = System.getProperty("org.jboss.boot.log.file");

let filePath = Paths.get(path);
values.addProperty("filePath", filePath.toString());
let bytes = Files.readAllBytes(filePath);

let lines = new String(bytes).split(System.lineSeparator());

let list = Arrays.asList(lines);
Collections.reverse(list);
list = list.stream().limit(1000).collect(Collectors.toList());

let content = String.join(System.lineSeparator(), list);
values.addProperty("content", content);
res.addProperty("log", content);

ServiceContext.getCurrent().setJsonResponse(res);
mensagem = content;
