package com.jayaxp7.rachaofutsal;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import org.java_websocket.WebSocket;
import org.java_websocket.handshake.ClientHandshake;
import org.java_websocket.server.WebSocketServer;

import java.net.Inet4Address;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.NetworkInterface;
import java.util.Collections;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;

@CapacitorPlugin(name = "LanServer")
public class LanServerPlugin extends Plugin {
    private WebSocketServer server;
    private final Map<String, WebSocket> conns = new ConcurrentHashMap<>();
    private final AtomicInteger seq = new AtomicInteger();

    @PluginMethod
    public void start(PluginCall call) {
        int port = call.getInt("port", 41234);
        stopServer();
        server = new WebSocketServer(new InetSocketAddress(port)) {
            @Override
            public void onOpen(WebSocket c, ClientHandshake h) {
                String id = "c" + seq.incrementAndGet();
                c.setAttachment(id);
                conns.put(id, c);
                JSObject o = new JSObject();
                o.put("id", id);
                o.put("path", h.getResourceDescriptor());
                notifyListeners("open", o);
            }

            @Override
            public void onClose(WebSocket c, int code, String reason, boolean remote) {
                String id = c.getAttachment();
                if (id != null && conns.remove(id) != null) {
                    JSObject o = new JSObject();
                    o.put("id", id);
                    notifyListeners("close", o);
                }
            }

            @Override
            public void onMessage(WebSocket c, String msg) {
                String id = c.getAttachment();
                if (id == null) return;
                JSObject o = new JSObject();
                o.put("id", id);
                o.put("data", msg);
                notifyListeners("msg", o);
            }

            @Override
            public void onError(WebSocket c, Exception e) {
                if (c == null) {
                    JSObject o = new JSObject();
                    o.put("error", String.valueOf(e.getMessage()));
                    notifyListeners("fail", o);
                }
            }

            @Override
            public void onStart() {}
        };
        server.setReuseAddr(true);
        server.setTcpNoDelay(true);
        server.start();
        call.resolve();
    }

    @PluginMethod
    public void send(PluginCall call) {
        WebSocket c = conns.get(call.getString("id", ""));
        try { if (c != null) c.send(call.getString("data", "")); } catch (Exception ignored) {}
        call.resolve();
    }

    @PluginMethod
    public void broadcast(PluginCall call) {
        String data = call.getString("data", "");
        String except = call.getString("except", "");
        for (Map.Entry<String, WebSocket> e : conns.entrySet()) {
            if (e.getKey().equals(except)) continue;
            try { e.getValue().send(data); } catch (Exception ignored) {}
        }
        call.resolve();
    }

    @PluginMethod
    public void close(PluginCall call) {
        WebSocket c = conns.remove(call.getString("id", ""));
        try { if (c != null) c.close(); } catch (Exception ignored) {}
        call.resolve();
    }

    @PluginMethod
    public void stop(PluginCall call) {
        stopServer();
        call.resolve();
    }

    @PluginMethod
    public void ips(PluginCall call) {
        JSArray arr = new JSArray();
        try {
            for (NetworkInterface ni : Collections.list(NetworkInterface.getNetworkInterfaces())) {
                if (!ni.isUp() || ni.isLoopback()) continue;
                for (InetAddress a : Collections.list(ni.getInetAddresses())) {
                    if (a instanceof Inet4Address && !a.isLoopbackAddress()) arr.put(a.getHostAddress());
                }
            }
        } catch (Exception ignored) {}
        JSObject o = new JSObject();
        o.put("ips", arr);
        call.resolve(o);
    }

    private void stopServer() {
        if (server != null) {
            try { server.stop(300); } catch (Exception ignored) {}
            server = null;
        }
        conns.clear();
    }

    @Override
    protected void handleOnDestroy() {
        stopServer();
    }
}
