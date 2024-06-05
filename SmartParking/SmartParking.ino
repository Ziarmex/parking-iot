/**
 * Proximity Detection Module
 * 
 * ESP32-based range detection system using ultrasonic transducers.
 * Exposes HTTP endpoint for real-time space availability data.
 */

#include <WiFi.h>
#include "ESPExpress.h"
#include <ArduinoJson.h>

// System parameters
namespace SystemParams {
  constexpr char NETWORK_NAME[] = "wifi-name";
  constexpr char NETWORK_KEY[] = "wifi-password";
  constexpr int HTTP_PORT = 80;
  constexpr float PROXIMITY_LIMIT = 50.0;
  constexpr unsigned long ECHO_WAIT_TIME = 40000;
  constexpr int TRANSDUCER_CONFIG[6][2] = {
    {13, 12}, {14, 27}, {26, 25},
    {33, 32}, {5,  18}, {19, 21}
  };
  constexpr int INDICATOR_OUTPUTS[6] = {2, 4, 15, 16, 17, 22};
  constexpr unsigned long PROBE_TIMEOUT = 5000;
}

ESPExpress httpServer(SystemParams::HTTP_PORT);

struct DetectionModule {
  bool transducerActive[6] = {false};
  
  struct SpaceData {
    int identifier;
    bool inUse;
    float rangeValue;
    bool active;
  };
  
  void initialize() {
    for (int idx = 0; idx < 6; idx++) {
      pinMode(SystemParams::TRANSDUCER_CONFIG[idx][0], OUTPUT);
      pinMode(SystemParams::TRANSDUCER_CONFIG[idx][1], INPUT_PULLDOWN);
      pinMode(SystemParams::INDICATOR_OUTPUTS[idx], OUTPUT);
      digitalWrite(SystemParams::INDICATOR_OUTPUTS[idx], LOW);
    }
    scanTransducers();
  }
  
  void scanTransducers() {
    Serial.println("Scanning for active transducers...");
    
    for (int idx = 0; idx < 6; idx++) {
      pinMode(SystemParams::TRANSDUCER_CONFIG[idx][1], INPUT_PULLUP);
      delay(5);
      bool pullupTest = (digitalRead(SystemParams::TRANSDUCER_CONFIG[idx][1]) == HIGH);
      
      pinMode(SystemParams::TRANSDUCER_CONFIG[idx][1], INPUT_PULLDOWN);
      delay(5);
      
      digitalWrite(SystemParams::TRANSDUCER_CONFIG[idx][0], HIGH);
      delayMicroseconds(10);
      digitalWrite(SystemParams::TRANSDUCER_CONFIG[idx][0], LOW);
      
      unsigned long probeStart = micros();
      bool responseDetected = false;
      
      while (micros() - probeStart < SystemParams::PROBE_TIMEOUT) {
        if (digitalRead(SystemParams::TRANSDUCER_CONFIG[idx][1]) == HIGH) {
          responseDetected = true;
          break;
        }
      }
      
      transducerActive[idx] = responseDetected || pullupTest;
      
      Serial.printf("Unit %d: %s (response: %s, pullup: %s)\n", 
                    idx+1,
                    transducerActive[idx] ? "ACTIVE" : "INACTIVE",
                    responseDetected ? "YES" : "NO",
                    pullupTest ? "YES" : "NO");
      
      delay(50);
    }
  }
  
  float readRange(int unitIndex) {
    if (!transducerActive[unitIndex]) return -1.0;
    
    int triggerPin = SystemParams::TRANSDUCER_CONFIG[unitIndex][0];
    int echoPin = SystemParams::TRANSDUCER_CONFIG[unitIndex][1];
    
    digitalWrite(triggerPin, LOW);
    delayMicroseconds(2);
    digitalWrite(triggerPin, HIGH);
    delayMicroseconds(10);
    digitalWrite(triggerPin, LOW);
    
    unsigned long echoTime = pulseIn(echoPin, HIGH, SystemParams::ECHO_WAIT_TIME);
    float measuredRange = echoTime * 0.034 / 2.0;
    
    return (echoTime == 0) ? -1.0 : measuredRange;
  }
  
  SpaceData* refreshAllSpaces() {
    static SpaceData spaces[6];
    
    for (int idx = 0; idx < 6; idx++) {
      float range = readRange(idx);
      bool inUse = (range > 0 && range < SystemParams::PROXIMITY_LIMIT);
      
      if (transducerActive[idx]) {
        digitalWrite(SystemParams::INDICATOR_OUTPUTS[idx], inUse ? HIGH : LOW);
      }
      
      spaces[idx] = {
        .identifier = idx + 1,
        .inUse = inUse,
        .rangeValue = range,
        .active = transducerActive[idx]
      };
    }
    
    return spaces;
  }
  
  String buildResponseJson() {
    DynamicJsonDocument doc(512);
    doc["data_type"] = "space_availability";
    JsonArray spacesArray = doc.createNestedArray("spaces");
    
    SpaceData* spaces = refreshAllSpaces();
    
    for (int idx = 0; idx < 6; idx++) {
      JsonObject space = spacesArray.createNestedObject();
      space["identifier"] = spaces[idx].identifier;
      space["in_use"] = spaces[idx].inUse;
      space["range_cm"] = spaces[idx].rangeValue;
      space["active"] = spaces[idx].active;
    }
    
    String output;
    serializeJson(doc, output);
    return output;
  }
};

DetectionModule detectionModule;

void configureEndpoints() {
  httpServer.enableCORS("*");
  
  httpServer.options("/*", [](Request& req, Response& res) {
    res.status(204)
       .setHeader("Access-Control-Allow-Methods", "GET,OPTIONS")
       .end();
  });
  
  httpServer.get("/", [](Request &req, Response &res) {
    String responseData = detectionModule.buildResponseJson();
    
    res.status(200)
       .setHeader("Content-Type", "application/json")
       .send(responseData);
  });
}

void establishNetwork() {
  Serial.print("Establishing network connection");
  WiFi.begin(SystemParams::NETWORK_NAME, SystemParams::NETWORK_KEY);
  
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print('.');
  }
  
  Serial.println("\nNetwork established. IP: " + WiFi.localIP().toString());
}

void setup() {
  Serial.begin(115200);
  detectionModule.initialize();
  establishNetwork();
  configureEndpoints();
  httpServer.listen("HTTP server active → GET / for availability data");
}

void loop() {
  delay(10);
}